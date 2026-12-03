/**
 * UrbanTree v6.0 — G2.5 Standardized Dual-Driver Database Adapter
 * Hỗ trợ song song: DB_DRIVER=sqlite (mặc định) | DB_DRIVER=postgres
 * - Parser SQL đầy đủ: xử lý string literals ('...'), quoted identifiers ("..."),
 *   line comments (--), block comments, dollar-quotes ($$...$$),
 *   và escaped `\?` cho toán tử JSONB của PostgreSQL.
 * - Hỗ trợ Transaction trên cùng 1 connection, insertReturningId, và date math helpers.
 */
const { AsyncLocalStorage } = require('async_hooks');
const sqliteDb = require('./db');

const DB_DRIVER = (process.env.DB_DRIVER || 'sqlite').toLowerCase() === 'postgres' ? 'postgres' : 'sqlite';

// 🔒 R1 (AUD-002): Mutex bất đồng bộ chỉ dành riêng cho SQLite transaction
// + AsyncLocalStorage để hỗ trợ nested transaction bằng SAVEPOINT mà không deadlock.
const sqliteTxStorage = new AsyncLocalStorage();
let sqliteMutexTail = Promise.resolve();
let savepointCounter = 0;

function acquireSqliteTxLock() {
  let release;
  const next = new Promise((resolve) => {
    release = resolve;
  });
  const wait = sqliteMutexTail;
  sqliteMutexTail = sqliteMutexTail.then(() => next, () => next);
  return wait.then(() => release);
}

/**
 * Chuyển đổi `?` placeholder sang `$1, $2, ...` cho PostgreSQL một cách an toàn tuyệt đối.
 */
function convertPlaceholdersToPg(sql) {
  let out = '';
  let idx = 1;
  const len = sql.length;
  let i = 0;

  while (i < len) {
    const ch = sql[i];
    const next = sql[i + 1];

    // 1. Line comment: -- ... \n
    if (ch === '-' && next === '-') {
      const nl = sql.indexOf('\n', i);
      if (nl === -1) {
        out += sql.slice(i);
        break;
      }
      out += sql.slice(i, nl + 1);
      i = nl + 1;
      continue;
    }

    // 2. Block comment: /* ... */
    if (ch === '/' && next === '*') {
      const end = sql.indexOf('*/', i + 2);
      if (end === -1) {
        out += sql.slice(i);
        break;
      }
      out += sql.slice(i, end + 2);
      i = end + 2;
      continue;
    }

    // 3. Single-quoted string literal: '...' (hỗ trợ escape '')
    if (ch === "'") {
      let j = i + 1;
      while (j < len) {
        if (sql[j] === "'" && sql[j + 1] === "'") {
          j += 2;
          continue;
        }
        if (sql[j] === "'") {
          j++;
          break;
        }
        j++;
      }
      out += sql.slice(i, j);
      i = j;
      continue;
    }

    // 4. Double-quoted identifier: "..." (hỗ trợ escape "")
    if (ch === '"') {
      let j = i + 1;
      while (j < len) {
        if (sql[j] === '"' && sql[j + 1] === '"') {
          j += 2;
          continue;
        }
        if (sql[j] === '"') {
          j++;
          break;
        }
        j++;
      }
      out += sql.slice(i, j);
      i = j;
      continue;
    }

    // 5. Dollar-quoted string: $$...$$
    if (ch === '$' && next === '$') {
      const end = sql.indexOf('$$', i + 2);
      if (end === -1) {
        out += sql.slice(i);
        break;
      }
      out += sql.slice(i, end + 2);
      i = end + 2;
      continue;
    }

    // 6. Escaped `\?` (dành cho PostgreSQL JSONB operators ?, ?|, ?&)
    if (ch === '\\' && next === '?') {
      out += '?';
      i += 2;
      continue;
    }

    // 7. Actual bind parameter `?`
    if (ch === '?') {
      out += `$${idx++}`;
      i++;
      continue;
    }

    out += ch;
    i++;
  }

  return out;
}

let pgPool = null;
function getPgPool() {
  if (pgPool) return pgPool;
  const { Pool } = require('pg');
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error('DATABASE_URL is required when DB_DRIVER=postgres');
  }
  pgPool = new Pool({
    connectionString,
    max: parseInt(process.env.PG_POOL_MAX || '20', 10),
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 5000,
  });
  return pgPool;
}

function createSqliteExecutor(conn) {
  return {
    driver: 'sqlite',
    isPostgres: () => false,
    get(sql, params = []) {
      return new Promise((resolve, reject) => {
        conn.get(sql, params, (err, row) => (err ? reject(err) : resolve(row || null)));
      });
    },
    all(sql, params = []) {
      return new Promise((resolve, reject) => {
        conn.all(sql, params, (err, rows) => (err ? reject(err) : resolve(rows || [])));
      });
    },
    run(sql, params = []) {
      return new Promise((resolve, reject) => {
        conn.run(sql, params, function (err) {
          if (err) return reject(err);
          resolve({ lastID: this.lastID ?? null, changes: this.changes ?? 0, rows: [] });
        });
      });
    },
    async insertReturningId(sql, params = []) {
      const res = await this.run(sql, params);
      return { id: res.lastID, changes: res.changes };
    },
  };
}

function createPgExecutor(clientOrPool) {
  return {
    driver: 'postgres',
    isPostgres: () => true,
    async get(sql, params = []) {
      const pgSql = convertPlaceholdersToPg(sql);
      const res = await clientOrPool.query(pgSql, params);
      return res.rows[0] || null;
    },
    async all(sql, params = []) {
      const pgSql = convertPlaceholdersToPg(sql);
      const res = await clientOrPool.query(pgSql, params);
      return res.rows || [];
    },
    async run(sql, params = []) {
      const pgSql = convertPlaceholdersToPg(sql);
      const res = await clientOrPool.query(pgSql, params);
      const firstRow = res.rows && res.rows[0];
      return {
        lastID: firstRow && firstRow.id !== undefined ? firstRow.id : null,
        changes: res.rowCount ?? 0,
        rows: res.rows || [],
      };
    },
    async insertReturningId(sql, params = []) {
      const trimmed = sql.trim().replace(/;+$/, '');
      const hasReturning = /\bRETURNING\b/i.test(trimmed);
      const finalSql = hasReturning ? trimmed : `${trimmed} RETURNING id`;
      const res = await this.run(finalSql, params);
      return { id: res.lastID, changes: res.changes };
    },
  };
}

const dbAdapter = {
  driver: DB_DRIVER,
  isPostgres: () => DB_DRIVER === 'postgres',
  convertPlaceholdersToPg,

  /** Helper biểu thức thời gian tương thích 2 hệ quản trị */
  nowSql() {
    return DB_DRIVER === 'postgres' ? 'NOW()' : "datetime('now')";
  },
  nowPlusMinutesSql(minutes) {
    const mins = parseInt(minutes, 10) || 0;
    if (DB_DRIVER === 'postgres') {
      return `NOW() + INTERVAL '${mins} minutes'`;
    }
    const sign = mins >= 0 ? `+${mins}` : `${mins}`;
    return `datetime('now', '${sign} minutes')`;
  },

  get(sql, params = []) {
    if (DB_DRIVER === 'postgres') return createPgExecutor(getPgPool()).get(sql, params);
    return createSqliteExecutor(sqliteDb).get(sql, params);
  },

  all(sql, params = []) {
    if (DB_DRIVER === 'postgres') return createPgExecutor(getPgPool()).all(sql, params);
    return createSqliteExecutor(sqliteDb).all(sql, params);
  },

  run(sql, params = []) {
    if (DB_DRIVER === 'postgres') return createPgExecutor(getPgPool()).run(sql, params);
    return createSqliteExecutor(sqliteDb).run(sql, params);
  },

  insertReturningId(sql, params = []) {
    if (DB_DRIVER === 'postgres') return createPgExecutor(getPgPool()).insertReturningId(sql, params);
    return createSqliteExecutor(sqliteDb).insertReturningId(sql, params);
  },

  async transaction(workFn) {
    if (DB_DRIVER === 'postgres') {
      const client = await getPgPool().connect();
      const tx = createPgExecutor(client);
      try {
        await client.query('BEGIN');
        const result = await workFn(tx);
        await client.query('COMMIT');
        return result;
      } catch (err) {
        await client.query('ROLLBACK').catch(() => {});
        throw err;
      } finally {
        client.release();
      }
    }

    // Nếu đang ở bên trong 1 SQLite transaction (nested) -> dùng SAVEPOINT để tránh deadlock
    const activeCtx = sqliteTxStorage.getStore();
    if (activeCtx) {
      const spName = `sp_nested_${++savepointCounter}`;
      await activeCtx.tx.run(`SAVEPOINT ${spName}`);
      try {
        const result = await workFn(activeCtx.tx);
        await activeCtx.tx.run(`RELEASE SAVEPOINT ${spName}`);
        return result;
      } catch (err) {
        await activeCtx.tx.run(`ROLLBACK TO SAVEPOINT ${spName}`).catch(() => {});
        await activeCtx.tx.run(`RELEASE SAVEPOINT ${spName}`).catch(() => {});
        throw err;
      }
    }

    // Chiếm Mutex cho SQLite transaction cấp ngoài cùng (luôn giải phóng trong finally)
    const release = await acquireSqliteTxLock();
    const tx = createSqliteExecutor(sqliteDb);
    try {
      await tx.run('BEGIN TRANSACTION');
      try {
        const result = await sqliteTxStorage.run({ tx }, () => workFn(tx));
        await tx.run('COMMIT');
        return result;
      } catch (err) {
        await tx.run('ROLLBACK').catch(() => {});
        throw err;
      }
    } finally {
      release();
    }
  },

  async healthCheck() {
    const row = await this.get('SELECT 1 AS ok');
    return Boolean(row && (row.ok === 1 || row.ok === '1'));
  },

  async close() {
    if (pgPool) {
      await pgPool.end();
      pgPool = null;
    }
  },
};

module.exports = dbAdapter;
