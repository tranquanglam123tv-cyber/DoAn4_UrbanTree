const assert = require('node:assert/strict');
const http = require('node:http');
const os = require('node:os');
const { spawn } = require('node:child_process');
const path = require('node:path');

const BACKEND_DIR = path.resolve(__dirname, '..');
process.env.ALLOW_MOCK_BLOCKCHAIN = 'false';

const jwt = require(path.join(BACKEND_DIR, 'node_modules/jsonwebtoken'));
const app = require(path.join(BACKEND_DIR, 'src/app'));
const db = require(path.join(BACKEND_DIR, 'src/config/db'));
const dbAdapter = require(path.join(BACKEND_DIR, 'src/config/dbAdapter'));
const hashService = require(path.join(BACKEND_DIR, 'src/services/hashService'));
const blockchainClient = require(path.join(BACKEND_DIR, 'src/services/blockchainClient'));
const blockchainQueueService = require(path.join(BACKEND_DIR, 'src/services/blockchainQueueService'));
const sseService = require(path.join(BACKEND_DIR, 'src/services/sseService'));

const authRoutes = require(path.join(BACKEND_DIR, 'src/routes/authRoutes'));
const treeRoutes = require(path.join(BACKEND_DIR, 'src/routes/treeRoutes'));
const careRoutes = require(path.join(BACKEND_DIR, 'src/routes/careRoutes'));
const incidentRoutes = require(path.join(BACKEND_DIR, 'src/routes/incidentRoutes'));
const workOrderRoutes = require(path.join(BACKEND_DIR, 'src/routes/workOrderRoutes'));
const eventRoutes = require(path.join(BACKEND_DIR, 'src/routes/eventRoutes'));
const dashboardRoutes = require(path.join(BACKEND_DIR, 'src/routes/dashboardRoutes'));
const blockchainRoutes = require(path.join(BACKEND_DIR, 'src/routes/blockchainRoutes'));
const apiRoutes = require(path.join(BACKEND_DIR, 'src/routes/api'));

app.use('/api/auth', authRoutes);
app.use('/api/trees', treeRoutes);
app.use('/api/care-records', careRoutes);
app.use('/api/incidents', incidentRoutes);
app.use('/api/work-orders', workOrderRoutes);
app.use('/api/events', eventRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/blockchain', blockchainRoutes);
app.use('/api', apiRoutes);

const JWT_SECRET = process.env.JWT_SECRET || 'urbantree_jwt_super_secret_key_2026_doan4';

function sleep(ms) { return new Promise((r) => setTimeout(r, ms)); }

function request(baseUrl, method, urlPath, headers = {}, body = null) {
  return new Promise((resolve, reject) => {
    const u = new URL(baseUrl + urlPath);
    const data = body ? JSON.stringify(body) : null;
    const t0 = process.hrtime.bigint();
    const req = http.request(
      {
        hostname: u.hostname,
        port: u.port,
        path: u.pathname + u.search,
        method,
        headers: {
          'Content-Type': 'application/json',
          ...(data ? { 'Content-Length': Buffer.byteLength(data) } : {}),
          ...headers,
        },
      },
      (res) => {
        let raw = '';
        res.on('data', (c) => (raw += c));
        res.on('end', () => {
          const dtMs = Number(process.hrtime.bigint() - t0) / 1e6;
          let parsed = null;
          try { parsed = JSON.parse(raw); } catch { parsed = raw; }
          resolve({ status: res.statusCode, headers: res.headers, body: parsed, ms: dtMs });
        });
      }
    );
    req.on('error', reject);
    if (data) req.write(data);
    req.end();
  });
}

function summarize(name, durationsMs, failures = 0, totalWallMs = null) {
  const sorted = [...durationsMs].sort((a, b) => a - b);
  const n = sorted.length;
  const sum = sorted.reduce((a, b) => a + b, 0);
  const pick = (p) => sorted[Math.min(n - 1, Math.floor(p * n))];
  const avg = sum / n;
  const wallSec = (totalWallMs ?? sum) / 1000;
  return {
    name,
    samples: n,
    failures,
    errorRate: `${((failures / (n + failures)) * 100).toFixed(1)}%`,
    min: Number(sorted[0].toFixed(2)),
    avg: Number(avg.toFixed(2)),
    median: Number(pick(0.5).toFixed(2)),
    p95: Number(pick(0.95).toFixed(2)),
    p99: Number(pick(0.99).toFixed(2)),
    max: Number(sorted[n - 1].toFixed(2)),
    throughputRps: Number((n / Math.max(wallSec, 0.001)).toFixed(2)),
  };
}

async function run() {
  const server = await new Promise((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  const ts = Date.now();
  const tag = `BENCH-CP4-${ts}`;
  let hhProc = null;

  const adminToken = jwt.sign({ id: 1, role: 'ADMIN', username: 'admin' }, JWT_SECRET, { expiresIn: '1h' });
  const staffToken = jwt.sign({ id: 2, role: 'STAFF', username: 'staff_lam' }, JWT_SECRET, { expiresIn: '1h' });

  const envInfo = {
    os: `${os.type()} ${os.release()} (${os.arch()})`,
    cpu: os.cpus()[0]?.model || 'Unknown',
    cores: os.cpus().length,
    ramGb: Number((os.totalmem() / (1024 ** 3)).toFixed(1)),
    node: process.version,
  };
  console.log('ENV:', JSON.stringify(envInfo));

  try {
    // Start Hardhat node & deploy contract
    const hhCli = path.join(BACKEND_DIR, 'node_modules/hardhat/internal/cli/cli.js');
    hhProc = spawn(process.execPath, [hhCli, 'node'], { cwd: BACKEND_DIR, stdio: ['ignore', 'pipe', 'pipe'] });
    let hhReady = false;
    hhProc.stdout.on('data', (d) => { if (d.toString().includes('Started HTTP and WebSocket JSON-RPC server')) hhReady = true; });
    for (let i = 0; i < 40 && !hhReady; i++) await sleep(500);
    assert.ok(hhReady, 'Hardhat node did not start');
    await new Promise((resolve, reject) => {
      const dep = spawn(process.execPath, [hhCli, 'run', 'scripts/deploy.js', '--network', 'localhost'], { cwd: BACKEND_DIR, stdio: 'ignore' });
      dep.on('close', (c) => (c === 0 ? resolve() : reject(new Error('deploy failed'))));
    });

    const results = [];

    // 1. Hash Service CPU benchmark (100 samples, 5 warmup)
    const sampleTree = {
      id: '1', tree_code: 'TREE-001', species: 'Cây Bàng Đài Loan',
      location_name: 'Công viên 23/9, Q.1, TP.HCM', latitude: 10.76841234, longitude: 106.69345678,
      planted_date: '2023-01-15', health_status: 'Tốt', updated_at: '2026-12-05T09:00:00.000Z',
    };
    for (let i = 0; i < 5; i++) hashService.hashTreeProfile(sampleTree);
    const hashTimes = [];
    const tHashWall0 = process.hrtime.bigint();
    for (let i = 0; i < 100; i++) {
      const t0 = process.hrtime.bigint();
      hashService.hashTreeProfile(sampleTree);
      hashTimes.push(Number(process.hrtime.bigint() - t0) / 1e6);
    }
    results.push(summarize('Canonical JSON v1 + SHA-256 (CPU)', hashTimes, 0, Number(process.hrtime.bigint() - tHashWall0) / 1e6));

    // 2. GET /api/trees/1 (QR Lookup, 50 samples, 5 warmup)
    for (let i = 0; i < 5; i++) await request(baseUrl, 'GET', '/api/trees/1');
    const qrTimes = [];
    let qrFail = 0;
    const tQrWall0 = process.hrtime.bigint();
    for (let i = 0; i < 50; i++) {
      const r = await request(baseUrl, 'GET', '/api/trees/1');
      if (r.status === 200) qrTimes.push(r.ms); else qrFail++;
    }
    results.push(summarize('GET /api/trees/:id (QR Lookup)', qrTimes, qrFail, Number(process.hrtime.bigint() - tQrWall0) / 1e6));

    // 3. GET /api/trees (5,426 records GIS list, 30 samples, 3 warmup)
    for (let i = 0; i < 3; i++) await request(baseUrl, 'GET', '/api/trees');
    const listTimes = [];
    let listFail = 0;
    let treeCountSample = 0;
    const tListWall0 = process.hrtime.bigint();
    for (let i = 0; i < 30; i++) {
      const r = await request(baseUrl, 'GET', '/api/trees');
      if (r.status === 200) {
        listTimes.push(r.ms);
        treeCountSample = Array.isArray(r.body?.data) ? r.body.data.length : (Array.isArray(r.body) ? r.body.length : 0);
      } else listFail++;
    }
    results.push(summarize(`GET /api/trees (${treeCountSample} rows)`, listTimes, listFail, Number(process.hrtime.bigint() - tListWall0) / 1e6));

    // 4. GET /api/trees/nearby (GIS radius search, 30 samples, 3 warmup)
    for (let i = 0; i < 3; i++) await request(baseUrl, 'GET', '/api/trees/nearby?lat=10.77&lng=106.69&radius=1000');
    const gisTimes = [];
    let gisFail = 0;
    const tGisWall0 = process.hrtime.bigint();
    for (let i = 0; i < 30; i++) {
      const r = await request(baseUrl, 'GET', '/api/trees/nearby?lat=10.77&lng=106.69&radius=1000');
      if (r.status === 200) gisTimes.push(r.ms); else gisFail++;
    }
    results.push(summarize('GET /api/trees/nearby (GIS 1km)', gisTimes, gisFail, Number(process.hrtime.bigint() - tGisWall0) / 1e6));

    // 5. POST /api/incidents with X-Idempotency-Key (30 samples)
    const incTimes = [];
    let incFail = 0;
    const tIncWall0 = process.hrtime.bigint();
    for (let i = 0; i < 30; i++) {
      const r = await request(
        baseUrl,
        'POST',
        '/api/incidents',
        { 'X-Idempotency-Key': `${tag}-inc-${i}` },
        { tree_id: 1, severity: 'Cao', description: `${tag} incident ${i}`, reporter_name: 'Bench', reporter_phone: '0900000000' }
      );
      if (r.status === 201) incTimes.push(r.ms); else incFail++;
    }
    results.push(summarize('POST /api/incidents (SQLite+Idem+SSE)', incTimes, incFail, Number(process.hrtime.bigint() - tIncWall0) / 1e6));

    // 6a. Enqueue Job benchmark (30 unique records, without worker race)
    const enqTimes = [];
    for (let i = 0; i < 30; i++) {
      const recId = `${tag}-ENQ-${i}`;
      const h = hashService.hashTreeProfile({ ...sampleTree, tree_code: recId });
      const tEnq0 = process.hrtime.bigint();
      await dbAdapter.run(
        `INSERT INTO blockchain_anchor_jobs (entity_type, entity_id, payload_hash, status, retry_count, next_retry_at)
         VALUES ('TREE_PROFILE', ?, ?, 'PENDING', 0, CURRENT_TIMESTAMP)`,
        [recId, h]
      );
      enqTimes.push(Number(process.hrtime.bigint() - tEnq0) / 1e6);
    }
    await dbAdapter.run('DELETE FROM blockchain_anchor_jobs WHERE entity_id LIKE ?', [`${tag}-ENQ-%`]);
    results.push(summarize('SQLite Enqueue Job (blockchain_anchor_jobs)', enqTimes, 0));

    // 6b. Hardhat EVM anchorRecord benchmark (30 unique records, 3 warmup, single-writer no competition)
    const evmSubmitTimes = [];
    const evmWaitTimes = [];
    const evmTotalTimes = [];
    let evmFail = 0;
    const evmIds = [];
    const { ethers } = require(path.join(BACKEND_DIR, 'node_modules/ethers'));
    const deployed = require(path.join(BACKEND_DIR, 'deployed-contract.json'));
    const provider = new ethers.JsonRpcProvider(process.env.BLOCKCHAIN_RPC_URL || 'http://127.0.0.1:8545');
    const baseSigner = new ethers.Wallet(
      process.env.DEPLOYER_PRIVATE_KEY || '0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80',
      provider
    );
    const signer = new ethers.NonceManager(baseSigner);
    const abi = ['function anchorRecord(string _recordId, string _recordType, string _dataHash) external'];
    const contract = new ethers.Contract(deployed.contractAddress, abi, signer);

    for (let i = 0; i < 3; i++) {
      const wId = `${tag}-WARM-${i}`;
      const h = hashService.hashTreeProfile({ ...sampleTree, tree_code: wId });
      const tx = await contract.anchorRecord(wId, 'TREE_PROFILE', h);
      await tx.wait();
    }

    const tEvmWall0 = process.hrtime.bigint();
    for (let i = 0; i < 30; i++) {
      const recId = `${tag}-EVM-${i}`;
      evmIds.push(recId);
      const h = hashService.hashTreeProfile({ ...sampleTree, tree_code: recId });
      try {
        const t0 = process.hrtime.bigint();
        const tx = await contract.anchorRecord(recId, 'TREE_PROFILE', h);
        const t1 = process.hrtime.bigint();
        await tx.wait();
        const t2 = process.hrtime.bigint();
        evmSubmitTimes.push(Number(t1 - t0) / 1e6);
        evmWaitTimes.push(Number(t2 - t1) / 1e6);
        evmTotalTimes.push(Number(t2 - t0) / 1e6);
      } catch {
        evmFail++;
      }
    }
    const evmWallMs = Number(process.hrtime.bigint() - tEvmWall0) / 1e6;
    results.push(summarize('Hardhat EVM tx.submit (anchorRecord)', evmSubmitTimes, evmFail, evmWallMs));
    results.push(summarize('Hardhat EVM tx.wait (Confirmation)', evmWaitTimes, evmFail, evmWallMs));
    results.push(summarize('Hardhat EVM anchorRecord (Total)', evmTotalTimes, evmFail, evmWallMs));

    // 7. GET /api/blockchain/verify/:id (30 samples)
    const verTimes = [];
    let verFail = 0;
    const firstId = evmIds[0];
    const firstHash = hashService.hashTreeProfile({ ...sampleTree, tree_code: firstId });
    for (let i = 0; i < 3; i++) await request(baseUrl, 'GET', `/api/blockchain/verify/${firstId}?currentHash=${firstHash}`);
    const tVerWall0 = process.hrtime.bigint();
    for (let i = 0; i < 30; i++) {
      const r = await request(baseUrl, 'GET', `/api/blockchain/verify/${firstId}?currentHash=${firstHash}`);
      if (r.status === 200 && r.body?.isValid) verTimes.push(r.ms); else verFail++;
    }
    results.push(summarize('GET /api/blockchain/verify/:id (EVM)', verTimes, verFail, Number(process.hrtime.bigint() - tVerWall0) / 1e6));

    // 8. Concurrent SQLite writes (15 parallel POST /api/incidents -> 0 SQLITE_BUSY)
    const concReqs = Array.from({ length: 15 }, (_, i) =>
      request(baseUrl, 'POST', '/api/incidents', { 'X-Idempotency-Key': `${tag}-conc-${i}` }, {
        tree_id: 1, severity: 'Trung bình', description: `${tag} concurrent ${i}`, reporter_name: 'Bench', reporter_phone: '0900000000'
      })
    );
    const tConc0 = process.hrtime.bigint();
    const concRes = await Promise.all(concReqs);
    const concWallMs = Number(process.hrtime.bigint() - tConc0) / 1e6;
    const concOk = concRes.filter((r) => r.status === 201).length;
    const concStatuses = concRes.map((r) => r.status);
    console.log(`CONCURRENT_WRITES_15: ok=${concOk}/15 wallMs=${concWallMs.toFixed(2)} statuses=${JSON.stringify(concStatuses)}`);

    // 9. Concurrent Idempotency Storm (10 simultaneous requests with SAME X-Idempotency-Key)
    const stormKey = `${tag}-idem-storm`;
    const stormRes = await Promise.all(
      Array.from({ length: 10 }, () =>
        request(baseUrl, 'POST', '/api/incidents', { 'X-Idempotency-Key': stormKey }, {
          tree_id: 1, severity: 'Cao', description: `${tag} idem storm`, reporter_name: 'Bench', reporter_phone: '0900000000'
        })
      )
    );
    const storm201 = stormRes.filter((r) => r.status === 201).length;
    const storm409 = stormRes.filter((r) => r.status === 409).length;
    const stormStatuses = stormRes.map((r) => r.status);
    const stormRows = await dbAdapter.get('SELECT COUNT(*) as c FROM incidents WHERE description = ?', [`${tag} idem storm`]);
    console.log(`IDEMPOTENCY_STORM_10: 201=${storm201}, 409=${storm409}, dbRows=${stormRows.c}, statuses=${JSON.stringify(stormStatuses)}`);

    // 10. Module 7 (WorkOrder API) + Module 9 (SSE 10 concurrent clients)
    const woList = await request(baseUrl, 'GET', '/api/work-orders', { Authorization: `Bearer ${adminToken}` });
    assert.equal(woList.status, 200);
    console.log(`WORK_ORDER_API: GET /api/work-orders=200 (count=${woList.body?.data?.length ?? 'ok'})`);

    // SSE 10 concurrent clients + delivery latency + Last-Event-ID reconnect replay
    const sseClients = [];
    let sseReceived = 0;
    const sseLatencies = [];
    let lastEvtId = null;
    for (let i = 0; i < 10; i++) {
      await new Promise((resolve) => {
        const u = new URL(`${baseUrl}/api/events?token=${staffToken}`);
        const req = http.get({ hostname: u.hostname, port: u.port, path: u.pathname + u.search }, (res) => {
          res.on('data', (chunk) => {
            const txt = chunk.toString();
            if (txt.includes('bench.ping')) {
              sseReceived++;
              const idM = txt.match(/id:\s*(\S+)/);
              if (idM) lastEvtId = idM[1];
              const m = txt.match(/"ts":(\d+)/);
              if (m) sseLatencies.push(Date.now() - Number(m[1]));
            }
          });
          sseClients.push({ req, res });
          resolve();
        });
      });
    }
    await sleep(150);
    const connectedCount = sseService.getClientCount();
    const sentEvt = sseService.broadcast({
      eventType: 'bench.ping',
      entityType: 'system',
      entityId: 'bench-1',
      targetRoles: ['ADMIN', 'STAFF'],
      payload: { ts: Date.now() },
    });
    await sleep(300);
    sseClients.forEach(({ req }) => req.destroy());

    // Reconnect replay test using Last-Event-ID
    const missedEvt = sseService.broadcast({
      eventType: 'bench.missed',
      entityType: 'system',
      entityId: 'bench-2',
      targetRoles: ['ADMIN', 'STAFF'],
      payload: { recovered: true },
    });
    let replayed = false;
    await new Promise((resolve) => {
      const u = new URL(`${baseUrl}/api/events?token=${staffToken}`);
      const req = http.get(
        {
          hostname: u.hostname,
          port: u.port,
          path: u.pathname + u.search,
          headers: { 'Last-Event-ID': sentEvt.eventId },
        },
        (res) => {
          res.on('data', (chunk) => {
            if (chunk.toString().includes(missedEvt.eventId)) {
              replayed = true;
              req.destroy();
              resolve();
            }
          });
          setTimeout(() => { req.destroy(); resolve(); }, 500);
        }
      );
    });
    console.log(`SSE_CONCURRENT_10: connected=${connectedCount} delivered=${sseReceived}/10 avgLatencyMs=${sseLatencies.length ? (sseLatencies.reduce((a,b)=>a+b,0)/sseLatencies.length).toFixed(2) : 'n/a'} reconnectReplay=${replayed}`);

    console.log('BENCHMARK_RESULTS_JSON:' + JSON.stringify(results));
  } finally {
    await dbAdapter.run('DELETE FROM incidents WHERE description LIKE ?', [`${tag}%`]);
    await dbAdapter.run('DELETE FROM idempotency_keys WHERE key LIKE ?', [`${tag}%`]);
    await dbAdapter.run('DELETE FROM blockchain_anchor_jobs WHERE entity_id LIKE ?', [`${tag}%`]);
    await dbAdapter.run('DELETE FROM blockchain_audits WHERE record_id LIKE ?', [`${tag}%`]);
    if (hhProc) hhProc.kill();
    server.close();
    await sleep(300);
    db.close();
  }
}

run().catch((err) => {
  console.error('BENCHMARK FAILED:', err);
  process.exit(1);
});
