const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const zlib = require('zlib');
const path = require('path');
require('dotenv').config();

const apiRoutes = require('./routes/api');
const treeRoutes = require('./routes/treeRoutes');
const incidentRoutes = require('./routes/incidentRoutes');
const careRoutes = require('./routes/careRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');
const registryRoutes = require('./registry');
const blockchainRoutes = require('./routes/blockchainRoutes');
const authRoutes = require('./routes/authRoutes');
const aiRoutes = require('./routes/aiRoutes');
const workOrderRoutes = require('./routes/workOrderRoutes');
const eventRoutes = require('./routes/eventRoutes');
const notificationRoutes = require('./routes/notificationRoutes');

const app = express();
const PORT = process.env.PORT || 5001;

// 🛡️ BẢO VỆ HTTP HEADERS CHUYÊN SÂU BẰNG HELMET (OWASP TOP 10)
app.use(
  helmet({
    contentSecurityPolicy: false, // Để tương thích linh hoạt với Leaflet tile servers & inline styles demo
    crossOriginEmbedderPolicy: false,
  })
);

// Middlewares & CORS (Hỗ trợ Localhost, Mobile PWA & Cloudflare Tunnel *.trycloudflare.com)
// 🔒 REMEDIATION VULN-LEAK-001: Trong production chặn triệt để origin lạ khi bật credentials: true
const allowedOriginRegex = /^(http:\/\/localhost(:\d+)?|http:\/\/127\.0\.0\.1(:\d+)?|https:\/\/.*\.trycloudflare\.com)$/;
app.use(cors({
  origin: (origin, callback) => {
    if (!origin || allowedOriginRegex.test(origin)) {
      callback(null, true);
    } else if (process.env.NODE_ENV === 'production') {
      callback(new Error('Chặn bởi chính sách bảo mật CORS: Origin không được phép truy cập API'));
    } else {
      // Trong môi trường testing/dev nội bộ, cho phép linh hoạt
      callback(null, true);
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'Accept']
}));
app.options('*', cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));

// 🗜️ Nén Gzip tự động cho các phản hồi JSON/Text > 1KB (giảm ~70-80% băng thông API)
app.use((req, res, next) => {
  const acceptEncoding = req.headers['accept-encoding'] || '';
  if (!acceptEncoding.includes('gzip') || req.path === '/api/events') {
    return next();
  }
  const origJson = res.json.bind(res);
  res.json = (body) => {
    const str = JSON.stringify(body);
    if (str.length < 1024) return origJson(body);
    zlib.gzip(Buffer.from(str, 'utf8'), (err, compressed) => {
      if (err) return origJson(body);
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.setHeader('Content-Encoding', 'gzip');
      res.setHeader('Vary', 'Accept-Encoding');
      return res.send(compressed);
    });
    return res;
  };
  next();
});

// 🚦 Rate Limiting bảo vệ API khỏi quá tải đồng thời & spam request
const apiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Quá nhiều yêu cầu từ IP này, vui lòng thử lại sau ít phút.' },
});
const aiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Giới hạn tần suất gọi AI (30 lượt/phút), vui lòng đợi giây lát.' },
});
app.use('/api', apiLimiter);
app.use(['/api/ai', '/api/v1/ai'], aiLimiter);

// Phục vụ file tĩnh và trang Verifier (A18/A19)
app.use(express.static(path.join(__dirname, 'public')));
app.get('/verifier', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'verifier.html'));
});
app.get('/citizen', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'citizen.html'));
});
app.get('/admin', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'admin.html'));
});

// Đăng ký API Routes
// 1. Module Xác thực & Bảo mật (Thuận)
app.use('/api/v1/auth', authRoutes);
app.use('/api/auth', authRoutes);

// 2. Module 4 Engine Trí tuệ Nhân tạo Gemini AI (Lâm)
app.use('/api/v1/ai', aiRoutes);
app.use('/api/ai', aiRoutes);

// 3. Database & Nghiệp vụ quản lý cây xanh theo từng Module chuẩn hóa (Thuận)
app.use('/api/v1/trees', treeRoutes);
app.use('/api/trees', treeRoutes);
app.use('/api/v1/incidents', incidentRoutes);
app.use('/api/incidents', incidentRoutes);
app.use('/api/v1/care-records', careRoutes);
app.use('/api/care-records', careRoutes);
app.use('/api/v1/dashboard', dashboardRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/work-orders', workOrderRoutes);
app.use('/api/events', eventRoutes);
app.use('/api/v1/notifications', notificationRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api', apiRoutes); // Giữ tương thích ngược

// 4. Blockchain Smart Contract & Đối chiếu toàn vẹn dữ liệu (Lâm)
app.use('/api', registryRoutes);              // Legacy endpoint (/api/record, /api/verify/:id)
app.use('/api/blockchain', blockchainRoutes); // Chuẩn Master Spec v2 (/api/blockchain/anchor, verify, explorer...)

// Root endpoint kiểm tra trạng thái máy chủ
const dbAdapter = require('./config/dbAdapter');
app.get('/health', async (req, res) => {
  try {
    const dbOk = await dbAdapter.healthCheck();
    return res.status(dbOk ? 200 : 503).json({
      status: dbOk ? 'ok' : 'degraded',
      driver: dbAdapter.driver,
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    return res.status(503).json({ status: 'error', driver: dbAdapter.driver, error: err.message });
  }
});

app.get('/', (req, res) => {
  res.json({
    project: 'UrbanTree Backend API, Gemini AI & Blockchain Registry',
    status: 'Running',
    version: '2.5.0 (Đồ án 4)',
    endpoints: {
      auth: {
        google: '/api/v1/auth/google',
        otpSend: '/api/v1/auth/otp/send',
        otpVerify: '/api/v1/auth/otp/verify',
        refresh: '/api/v1/auth/refresh',
        me: '/api/v1/auth/me'
      },
      ai: {
        treeHealth: '/api/v1/ai/trees/:id/health',
        climateMatch: '/api/v1/ai/climate-match',
        riskPredict: '/api/v1/ai/trees/:id/risk',
        careAdvisor: '/api/v1/ai/trees/:id/care-plan'
      },
      dashboard: '/api/dashboard/stats',
      trees: '/api/trees',
      incidents: '/api/incidents',
      careRecords: '/api/care-records',
      blockchain: {
        status: '/api/blockchain/status',
        anchor: '/api/blockchain/anchor',
        verify: '/api/blockchain/verify/:recordId',
        explorer: '/api/blockchain/explorer',
        record: '/api/blockchain/record/:recordId'
      }
    }
  });
});

const os = require('os');

function getLocalNetworkInfo() {
  const interfaces = os.networkInterfaces();
  const hostname = os.hostname();
  let wifiIp = 'localhost';

  for (const name of Object.keys(interfaces)) {
    for (const iface of interfaces[name]) {
      if (iface.family === 'IPv4' && !iface.internal) {
        wifiIp = iface.address;
        break;
      }
    }
    if (wifiIp !== 'localhost') break;
  }

  return {
    ip: wifiIp,
    hostname: `${hostname.toLowerCase()}.local`
  };
}

// API Thông tin mạng nội bộ & Tự động đổi IP theo Wi-Fi
app.get('/api/system/network', (req, res) => {
  const net = getLocalNetworkInfo();
  res.json({
    success: true,
    data: {
      ...net,
      frontendUrl: `http://${net.ip}:3000`,
      frontendMdnsUrl: `http://${net.hostname}:3000`,
      citizenUrl: `http://${net.ip}:${PORT}/citizen`,
      citizenMdnsUrl: `http://${net.hostname}:${PORT}/citizen`
    }
  });
});

// Endpoint giám sát hàng đợi Blockchain bền vững (P0 Durability Engine)
const blockchainQueueService = require('./services/blockchainQueueService');
app.get('/api/blockchain/queue-stats', async (req, res) => {
  try {
    const stats = await blockchainQueueService.getStats();
    res.json({ success: true, queue: stats });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Khởi chạy server nếu chạy trực tiếp
const cacheService = require('./services/cacheService');

if (require.main === module) {
  const net = getLocalNetworkInfo();
  const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(`====================================================`);
    console.log(`🚀 UrbanTree Backend Server (Host 0.0.0.0, Port ${PORT})`);
    console.log(`💻 Trên máy tính (PC):  http://localhost:${PORT}`);
    console.log(`📱 Trên điện thoại:     http://${net.ip}:${PORT}/citizen`);
    console.log(`✨ Hoặc dùng tên miền: http://${net.hostname}:${PORT}/citizen`);
    console.log(`====================================================`);

    // Khởi động Durable Persistent Worker phục hồi các job pending sau restart
    blockchainQueueService.startWorker();
  });

  // AUD-008: Graceful shutdown khi nhận SIGTERM / SIGINT
  let shuttingDown = false;
  const gracefulShutdown = async (signal) => {
    if (shuttingDown) return;
    shuttingDown = true;
    console.log(`\n🛑 [${signal}] Đang thực hiện graceful shutdown...`);
    const forceTimer = setTimeout(() => {
      console.warn('⚠️ Graceful shutdown timeout (5s), forcing exit.');
      process.exit(1);
    }, 5000);
    if (typeof forceTimer.unref === 'function') forceTimer.unref();

    try {
      await new Promise((resolve) => server.close(() => resolve()));
      await cacheService.close();
      await dbAdapter.close();
      clearTimeout(forceTimer);
      console.log('✅ Đã đóng HTTP server, Cache và Database an toàn.');
      process.exit(0);
    } catch (err) {
      console.error('❌ Lỗi khi graceful shutdown:', err.message);
      clearTimeout(forceTimer);
      process.exit(1);
    }
  };

  process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
  process.on('SIGINT', () => gracefulShutdown('SIGINT'));
}

module.exports = app;
