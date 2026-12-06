/**
 * UrbanTree v6.0 — G2.4 + R2 (AUD-003) Optional Redis Cache-Bypass Service with Circuit Breaker
 * Nguyên tắc:
 * 1. Redis KHÔNG BAO GIỜ là điểm lỗi đơn (SPOF). Nếu REDIS_URL trống, thiếu module `redis`,
 *    hoặc Redis mất kết nối, toàn bộ hệ thống tự động bypass về Database chính.
 * 2. Circuit Breaker (AUD-003): Khi Redis lỗi/mất kết nối, chuyển sang OPEN trong cooldown 30 giây,
 *    không retry liên tục; hết cooldown chuyển HALF_OPEN để thăm dò phục hồi về CLOSED.
 * 3. KHÔNG BAO GIỜ cache trạng thái Work Order, Idempotency hoặc Auth.
 */
const DEFAULT_COOLDOWN_MS = 30 * 1000;

const CACHE_KEYS = {
  DASHBOARD_STATS: 'urbantree:dashboard:stats',
};

class CacheService {
  constructor() {
    this.CACHE_KEYS = CACHE_KEYS;
    this.client = null;
    this.enabled = false;
    this.connecting = false;
    this.loggedUnavailable = false;

    // Circuit Breaker state: 'CLOSED' | 'OPEN' | 'HALF_OPEN'
    this.circuitState = 'CLOSED';
    this.openUntil = 0;
    this.cooldownMs = Number(process.env.REDIS_COOLDOWN_MS) > 0
      ? Number(process.env.REDIS_COOLDOWN_MS)
      : DEFAULT_COOLDOWN_MS;
    this.hasTrippedBefore = false;
    this._clientFactory = null;
    this.memoryCache = new Map();
    this.stats = {
      connectAttempts: 0,
      circuitTrips: 0,
      bypassedCalls: 0,
      recoveries: 0,
    };
  }

  _tripCircuit(err) {
    const wasOpen = this.circuitState === 'OPEN';
    this.circuitState = 'OPEN';
    this.openUntil = Date.now() + this.cooldownMs;
    this.hasTrippedBefore = true;
    this.enabled = false;
    this.stats.circuitTrips += 1;

    if (this.client) {
      const oldClient = this.client;
      this.client = null;
      try {
        if (typeof oldClient.disconnect === 'function') {
          oldClient.disconnect().catch(() => {});
        } else if (typeof oldClient.quit === 'function') {
          oldClient.quit().catch(() => {});
        }
      } catch {
        // ignore teardown errors
      }
    }

    if (!this.loggedUnavailable && !wasOpen) {
      this.loggedUnavailable = true;
      console.warn(
        `[CacheService] Redis unavailable, circuit OPEN for ${this.cooldownMs}ms (cache-bypass mode):`,
        err ? err.message : 'unknown error'
      );
    }
  }

  async ensureConnected() {
    const redisUrl = process.env.REDIS_URL;
    if (!redisUrl) return false;
    if (this.enabled && this.client && this.circuitState === 'CLOSED') return true;

    const now = Date.now();
    if (this.circuitState === 'OPEN') {
      if (now < this.openUntil) {
        this.stats.bypassedCalls += 1;
        return false;
      }
      // Cooldown elapsed -> probe once in HALF_OPEN state
      this.circuitState = 'HALF_OPEN';
    }

    if (this.connecting) {
      this.stats.bypassedCalls += 1;
      return false;
    }

    this.connecting = true;
    this.stats.connectAttempts += 1;
    try {
      let client;
      if (this._clientFactory) {
        client = this._clientFactory(redisUrl);
      } else {
        const { createClient } = require('redis');
        client = createClient({
          url: redisUrl,
          socket: { connectTimeout: 1500, reconnectStrategy: false },
        });
      }

      if (typeof client.on === 'function') {
        client.on('error', (err) => {
          this._tripCircuit(err);
        });
      }

      await client.connect();
      this.client = client;
      this.enabled = true;
      if (this.hasTrippedBefore || this.circuitState === 'HALF_OPEN') {
        this.stats.recoveries += 1;
      }
      this.circuitState = 'CLOSED';
      this.openUntil = 0;
      this.loggedUnavailable = false;
      return true;
    } catch (err) {
      this._tripCircuit(err);
      return false;
    } finally {
      this.connecting = false;
    }
  }

  async getJson(key) {
    try {
      if (await this.ensureConnected()) {
        const raw = await this.client.get(key);
        return raw ? JSON.parse(raw) : null;
      }
    } catch (err) {
      this._tripCircuit(err);
    }
    const mem = this.memoryCache.get(key);
    if (mem && mem.expiresAt > Date.now()) {
      return mem.value;
    }
    if (mem) this.memoryCache.delete(key);
    return null;
  }

  async setJson(key, value, ttlSeconds = 30) {
    if (this.memoryCache.size > 100) this.memoryCache.clear();
    this.memoryCache.set(key, { value, expiresAt: Date.now() + ttlSeconds * 1000 });
    try {
      if (!(await this.ensureConnected())) return true;
      await this.client.set(key, JSON.stringify(value), { EX: ttlSeconds });
      return true;
    } catch (err) {
      this._tripCircuit(err);
      return true;
    }
  }

  async invalidate(keys) {
    const list = Array.isArray(keys) ? keys : [keys];
    for (const k of list) this.memoryCache.delete(k);
    try {
      if (!(await this.ensureConnected())) return true;
      if (list.length > 0) {
        await this.client.del(list);
      }
      return true;
    } catch (err) {
      this._tripCircuit(err);
      return true;
    }
  }

  async invalidateDashboardStats() {
    return this.invalidate([CACHE_KEYS.DASHBOARD_STATS]);
  }

  getStatus() {
    return {
      enabled: this.enabled,
      circuitState: this.circuitState,
      openUntil: this.openUntil,
      cooldownMs: this.cooldownMs,
      stats: { ...this.stats },
    };
  }

  async resetForTest({ cooldownMs, clientFactory } = {}) {
    await this.close();
    this.circuitState = 'CLOSED';
    this.openUntil = 0;
    this.loggedUnavailable = false;
    this.hasTrippedBefore = false;
    this.connecting = false;
    this.cooldownMs = typeof cooldownMs === 'number' && cooldownMs > 0 ? cooldownMs : DEFAULT_COOLDOWN_MS;
    this._clientFactory = clientFactory || null;
    this.memoryCache.clear();
    this.stats = {
      connectAttempts: 0,
      circuitTrips: 0,
      bypassedCalls: 0,
      recoveries: 0,
    };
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
