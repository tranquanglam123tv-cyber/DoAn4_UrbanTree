const QRCode = require('qrcode');
const Tree = require('../models/Tree');
const dbAdapter = require('../config/dbAdapter');
const hashService = require('../services/hashService');
const blockchainQueueService = require('../services/blockchainQueueService');
const cacheService = require('../services/cacheService');

/**
 * 1. Lấy danh sách cây xanh (Hỗ trợ phân trang, lấy toàn bộ all=true và bộ lọc)
 * Endpoint: GET /api/trees?species=...&health_status=...&page=1&limit=50&all=true
 */
exports.getAllTrees = (req, res) => {
  const { species, health_status, page = 1, limit = 50, all } = req.query;
  const isAll = all === 'true' || all === '1';
  const pageNum = Math.max(1, parseInt(page) || 1);
  const limitNum = isAll ? 20000 : Math.max(1, Math.min(10000, parseInt(limit) || 50));
  const offset = isAll ? 0 : (pageNum - 1) * limitNum;

  Tree.getAll({ species, health_status, limit: limitNum, offset }, (err, rows) => {
    if (err) {
      return res.status(500).json({
        success: false,
        message: 'Lỗi truy vấn cơ sở dữ liệu cây xanh',
        error: err.message
      });
    }

    res.json({
      success: true,
      count: rows.length,
      page: pageNum,
      limit: limitNum,
      filters: {
        species: species || null,
        health_status: health_status || null
      },
      data: rows
    });
  });
};

/**
 * 2. Lấy chi tiết một cây theo ID số hoặc mã định danh tree_code (VD: TREE-001)
 * Endpoint: GET /api/trees/:id
 */
exports.getTreeById = (req, res) => {
  const { id } = req.params;

  const handleResult = (err, row) => {
    if (err) {
      return res.status(500).json({
        success: false,
        message: 'Lỗi truy vấn thông tin cây',
        error: err.message
      });
    }
    if (!row) {
      return res.status(404).json({
        success: false,
        message: `Không tìm thấy thông tin cây với định danh: ${id}`
      });
    }
    res.json({
      success: true,
      data: row
    });
  };

  // Nếu là số, ưu tiên tìm theo ID; nếu không thấy hoặc là chuỗi mã, tìm theo tree_code
  if (!isNaN(id)) {
    Tree.getById(id, (err, row) => {
      if (err) return handleResult(err);
      if (row) return res.json({ success: true, data: row });
      Tree.getByCode(id, handleResult);
    });
  } else {
    Tree.getByCode(id, handleResult);
  }
};

/**
 * 3. Tìm kiếm cây xanh theo vị trí xung quanh (GIS Radius Search)
 * Endpoint: GET /api/trees/nearby?lat=10.7758&lng=106.6912&radius=3
 */
exports.getNearbyTrees = (req, res) => {
  const { lat, lng, radius } = req.query;

  if (lat === undefined || lng === undefined) {
    return res.status(400).json({
      success: false,
      message: 'Vui lòng cung cấp tọa độ trung tâm lat và lng (Ví dụ: ?lat=10.7758&lng=106.6912&radius=5)'
    });
  }

  const latitude = parseFloat(lat);
  const longitude = parseFloat(lng);
  const radiusKm = parseFloat(radius) || 5;

  if (isNaN(latitude) || isNaN(longitude)) {
    return res.status(400).json({
      success: false,
      message: 'Tọa độ lat và lng phải là số thực hợp lệ'
    });
  }

  Tree.getNearby(latitude, longitude, radiusKm, (err, trees) => {
    if (err) {
      return res.status(500).json({
        success: false,
        message: 'Lỗi truy vấn cây xanh theo định vị GIS',
        error: err.message
      });
    }

    res.json({
      success: true,
      center: {
        latitude,
        longitude,
        radius_km: radiusKm
      },
      count: trees.length,
      data: trees
    });
  });
};

/**
 * 4. Thêm mới cây xanh, tự sinh mã QR và tự động neo Blockchain (THUAN-03 & Roadmap Ngày 5-6)
 * Endpoint: POST /api/trees
 */
exports.createTree = async (req, res) => {
  try {
    const {
      tree_code,
      tree_type_id,
      species,
      location_name,
      address,
      latitude,
      longitude,
      planted_date,
      height_meter,
      diameter_cm,
      health_status,
      status,
      image_url
    } = req.body;

    const actualCode = (tree_code || `TREE-${Date.now().toString().slice(-4)}`).trim().toUpperCase();
    const actualSpecies = (species || 'Cây Đô Thị').trim();
    const actualLocation = (location_name || 'Khu đô thị trung tâm').trim();
    const actualPlantedDate = planted_date || new Date().toISOString().split('T')[0];
    const actualLat = parseFloat(latitude) || 0;
    const actualLng = parseFloat(longitude) || 0;

    // 1. Tự sinh nội dung QR chuẩn định dạng JSON theo đặc tả THUAN-03
    const qrPayload = {
      app: 'UrbanTree',
      code: actualCode,
      verifyUrl: `https://urbantree.hcm.gov.vn/verify/${actualCode}`
    };

    // 2. Chuyển thành DataURL (Base64 PNG) chuẩn { errorCorrectionLevel: 'H', width: 400 }
    const qrCodeUrl = await QRCode.toDataURL(JSON.stringify(qrPayload), {
      errorCorrectionLevel: 'H',
      width: 400
    });

    // 3. Tính toán mã băm SHA-256 chuẩn Master Spec v2 (Zero Mismatch)
    const treeProfileData = {
      tree_code: actualCode,
      species: actualSpecies,
      location_name: actualLocation,
      latitude: actualLat,
      longitude: actualLng,
      planted_date: actualPlantedDate
    };
    const dataHash = hashService.hashTreeProfile(treeProfileData);

    // 4. Lưu cây + blockchain_audits (PENDING) + idempotency COMPLETED nguyên tử trong 1 transaction
    const responseBody = await dbAdapter.transaction(async (tx) => {
      const ins = await tx.insertReturningId(
        `INSERT INTO trees (
          tree_code, tree_type_id, species, location_name, address,
          latitude, longitude, planted_date, height_meter, diameter_cm,
          health_status, status, qr_code_url, image_url, data_hash
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          actualCode,
          tree_type_id || null,
          actualSpecies,
          actualLocation,
          address || actualLocation,
          actualLat,
          actualLng,
          actualPlantedDate,
          height_meter || null,
          diameter_cm || null,
          health_status || 'Tốt',
          status || 'ACTIVE',
          qrCodeUrl,
          image_url || null,
          dataHash
        ]
      );

      await tx.run(
        `INSERT INTO blockchain_audits (record_type, record_id, data_hash, status)
         VALUES (?, ?, ?, 'PENDING')`,
        ['TREE_PROFILE', actualCode, dataHash]
      );

      const newTree = await tx.get('SELECT * FROM trees WHERE id = ?', [ins.id]);
      const body = {
        success: true,
        message: 'Thêm mới cây xanh, tự sinh mã QR và đưa vào hàng đợi neo Blockchain thành công',
        data: {
          ...(newTree || { id: ins.id, tree_code: actualCode }),
          data_hash: dataHash
        },
        blockchain: {
          anchored: false,
          queued: true,
          status: 'PENDING',
          dataHash
        }
      };

      if (typeof req.commitIdempotency === 'function') {
        await req.commitIdempotency(tx, 201, body);
      }
      return body;
    });

    // 5. Đẩy tác vụ neo Blockchain bất đồng bộ vào hàng đợi bền vững sau khi commit DB
    const queueJob = await blockchainQueueService.enqueueJob({
      entityType: 'TREE_PROFILE',
      entityId: actualCode,
      payloadHash: dataHash
    });
    responseBody.blockchain.jobId = queueJob.jobId;
    responseBody.blockchain.status = queueJob.status;

    await cacheService.invalidateDashboardStats();
    return res.status(201).json(responseBody);
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Lỗi hệ thống khi tạo cây xanh và sinh mã QR',
      error: error.message
    });
  }
};

/**
 * 4.1. Thêm hàng loạt cây xanh (Bulk Insert với dbAdapter.transaction)
 * Endpoint: POST /api/trees/bulk
 */
exports.createTreesBulk = async (req, res) => {
  const { trees } = req.body;
  if (!Array.isArray(trees) || trees.length === 0) {
    return res.status(400).json({ success: false, message: 'Danh sách cây rỗng' });
  }

  try {
    const count = await dbAdapter.transaction(async (tx) => {
      let inserted = 0;
      for (const t of trees) {
        const code = t.publicCode || t.tree_code || `CT-${Date.now()}-${inserted}`;
        const species = t.displayName || t.species || 'Cây Xanh Đô Thị';
        const address = t.address || t.location_name || 'Ninh Kiều, Cần Thơ';
        const lat = parseFloat(t.latitude) || 10.034;
        const lng = parseFloat(t.longitude) || 105.787;
        const plantedDate = t.plantedAt || t.planted_date || '2023-01-01';
        const height = t.heightM || t.height_meter || 8;
        const diameter = t.diameterCm || t.diameter_cm || 25;
        const health = t.healthStatus === 'GOOD' ? 'Tốt' : t.healthStatus === 'CRITICAL' ? 'Nguy hiểm' : 'Tốt';

        await tx.run(
          `INSERT OR REPLACE INTO trees (
            tree_code, tree_type_id, species, location_name, address,
            latitude, longitude, planted_date, height_meter, diameter_cm,
            health_status, status, data_hash
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [code, 1, species, address, address, lat, lng, plantedDate, height, diameter, health, 'ACTIVE', t.payloadHash || null]
        );
        inserted++;
      }
      return inserted;
    });

    await cacheService.invalidateDashboardStats();
    res.json({ success: true, message: `Đã lưu vĩnh viễn ${count} cây vào SQLite Server`, count });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Lỗi commit bulk insert', error: err.message });
  }
};

/**
 * 5. Xuất hình ảnh mã QR (Tuân thủ đặc tả THUAN-03)
 * Endpoint: GET /api/trees/:id/qr
 * Mặc định: Trả về trực tiếp buffer hình ảnh PNG để hiển thị hoặc in ấn nhãn thẻ nhôm đúc
 * Nếu thêm ?format=json hoặc ?format=base64: Trả về chuỗi base64 qua JSON
 */
exports.generateQrCode = (req, res) => {
  const { id } = req.params;

  const onTreeFound = async (err, tree) => {
    if (err) {
      return res.status(500).json({
        success: false,
        message: 'Lỗi truy vấn cây xanh',
        error: err.message
      });
    }

    if (!tree) {
      return res.status(404).json({
        success: false,
        message: `Không tìm thấy cây với định danh: ${id} để xuất mã QR`
      });
    }

    try {
      // Nội dung mã QR chuẩn hóa
      const qrPayload = {
        app: 'UrbanTree',
        code: tree.tree_code,
        verifyUrl: `https://urbantree.hcm.gov.vn/verify/${tree.tree_code}`
      };

      // Tự động đồng bộ cập nhật qr_code_url trong DB nếu cây chưa có
      if (!tree.qr_code_url) {
        const base64Url = await QRCode.toDataURL(JSON.stringify(qrPayload), {
          errorCorrectionLevel: 'H',
          width: 400
        });
        Tree.updateQrUrl(tree.id, base64Url, () => {});
      }

      // Trường hợp ứng dụng muốn nhận chuỗi Base64 qua JSON
      if (req.query.format === 'json' || req.query.format === 'base64') {
        const base64Url = tree.qr_code_url || (await QRCode.toDataURL(JSON.stringify(qrPayload), {
          errorCorrectionLevel: 'H',
          width: 400
        }));

        return res.json({
          success: true,
          tree_code: tree.tree_code,
          species: tree.species,
          qr_code_url: base64Url
        });
      }

      // Mặc định: Trả về trực tiếp binary buffer PNG chuẩn công nghiệp
      const qrBuffer = await QRCode.toBuffer(JSON.stringify(qrPayload), {
        errorCorrectionLevel: 'H',
        type: 'png',
        width: 400,
        margin: 2
      });

      res.setHeader('Content-Type', 'image/png');
      res.setHeader('Content-Disposition', `inline; filename="qr-${tree.tree_code}.png"`);
      res.send(qrBuffer);
    } catch (qrErr) {
      res.status(500).json({
        success: false,
        message: 'Lỗi trong quá trình tạo file ảnh mã QR',
        error: qrErr.message
      });
    }
  };

  if (!isNaN(id)) {
    Tree.getById(id, (err, row) => {
      if (err) return onTreeFound(err);
      if (row) return onTreeFound(null, row);
      Tree.getByCode(id, onTreeFound);
    });
  } else {
    Tree.getByCode(id, onTreeFound);
  }
};

/**
 * 6. Cập nhật thông tin cây xanh
 * Endpoint: PUT /api/trees/:id
 */
exports.updateTree = async (req, res) => {
  const { id } = req.params;
  const rawBaseVersion = req.body.base_version ?? req.headers['x-base-version'];
  const {
    tree_type_id, species, location_name, address, latitude, longitude,
    planted_date, height_meter, diameter_cm, health_status, status,
    qr_code_url, image_url, data_hash
  } = req.body;

  try {
    const hasBaseVersion = rawBaseVersion !== undefined && rawBaseVersion !== null && rawBaseVersion !== '';
    const requestedBaseVersion = hasBaseVersion ? Number(rawBaseVersion) : null;
    const enforceVersion = hasBaseVersion && Number.isFinite(requestedBaseVersion);

    const result = await dbAdapter.transaction(async (tx) => {
      const whereClause = enforceVersion
        ? 'WHERE (id = ? OR tree_code = ?) AND COALESCE(version, 1) = ?'
        : 'WHERE id = ? OR tree_code = ?';

      const params = [
        tree_type_id ?? null, species ?? null, location_name ?? null, address ?? null,
        latitude ?? null, longitude ?? null, planted_date ?? null, height_meter ?? null,
        diameter_cm ?? null, health_status ?? null, status ?? null, qr_code_url ?? null,
        image_url ?? null, data_hash ?? null, id, id
      ];
      if (enforceVersion) {
        params.push(requestedBaseVersion);
      }

      const upd = await tx.run(
        `UPDATE trees
         SET tree_type_id = COALESCE(?, tree_type_id),
             species = COALESCE(?, species),
             location_name = COALESCE(?, location_name),
             address = COALESCE(?, address),
             latitude = COALESCE(?, latitude),
             longitude = COALESCE(?, longitude),
             planted_date = COALESCE(?, planted_date),
             height_meter = COALESCE(?, height_meter),
             diameter_cm = COALESCE(?, diameter_cm),
             health_status = COALESCE(?, health_status),
             status = COALESCE(?, status),
             qr_code_url = COALESCE(?, qr_code_url),
             image_url = COALESCE(?, image_url),
             data_hash = COALESCE(?, data_hash),
             version = COALESCE(version, 1) + 1,
             updated_at = CURRENT_TIMESTAMP
         ${whereClause}`,
        params
      );

      if (upd.changes === 0) {
        const existing = await tx.get(
          'SELECT id, tree_code, health_status, COALESCE(version, 1) AS version FROM trees WHERE id = ? OR tree_code = ?',
          [id, id]
        );
        if (!existing) {
          return { status: 404, body: { success: false, message: 'Không tìm thấy cây cần cập nhật' } };
        }
        if (enforceVersion) {
          const currentVersion = Number(existing.version || 1);
          return {
            status: 409,
            body: {
              success: false,
              conflict: true,
              entityType: 'TREE',
              entityId: id,
              baseVersion: requestedBaseVersion,
              currentVersion,
              message: `Phát hiện xung đột phiên bản cây (Base v${requestedBaseVersion} != Server v${currentVersion}).`,
              currentData: existing,
            }
          };
        }
        return { status: 404, body: { success: false, message: 'Không tìm thấy cây cần cập nhật' } };
      }

      const body = { success: true, message: 'Cập nhật thông tin cây xanh thành công' };
      if (typeof req.commitIdempotency === 'function') {
        await req.commitIdempotency(tx, 200, body);
      }
      return { status: 200, body };
    });

    if (result.status === 200) {
      try {
        const updatedTree = await dbAdapter.get('SELECT * FROM trees WHERE id = ? OR tree_code = ?', [id, id]);
        if (updatedTree && updatedTree.tree_code && updatedTree.species) {
          const newHash = hashService.hashTreeProfile(updatedTree);
          const versionedRecordId = `${updatedTree.tree_code}:v${updatedTree.version || 1}`;
          await dbAdapter.run('UPDATE trees SET data_hash = ?, is_anchored = 0 WHERE id = ?', [newHash, updatedTree.id]);
          await dbAdapter.run(
            `INSERT INTO blockchain_audits (record_type, record_id, data_hash, status) VALUES (?, ?, ?, 'PENDING')`,
            ['TREE_PROFILE', versionedRecordId, newHash]
          );
          const qJob = await blockchainQueueService.enqueueJob({
            entityType: 'TREE_PROFILE',
            entityId: versionedRecordId,
            payloadHash: newHash
          });
          result.body.blockchain = { queued: true, jobId: qJob.jobId, status: qJob.status, recordId: versionedRecordId, dataHash: newHash };
        }
      } catch (qErr) {
        // Không làm hỏng response cập nhật cây nếu hàng đợi tạm thời lỗi
      }
      await cacheService.invalidateDashboardStats();
    }
    return res.status(result.status).json(result.body);
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Lỗi cập nhật cây xanh', error: err.message });
  }
};

/**
 * 7. Giải tỏa / Đốn hạ cây (Soft Delete - UT-002)
 * Endpoint: DELETE /api/trees/:id
 */
exports.deleteTree = (req, res) => {
  const { id } = req.params;
  const { permitNumber, fellingReason, approvedByOfficer } = req.body || {};

  const onDone = async (err, result) => {
    if (err) {
      return res.status(500).json({
        success: false,
        message: 'Lỗi cập nhật hồ sơ giải tỏa / đốn hạ cây',
        error: err.message
      });
    }

    if (result.changes === 0) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy cây cần giải tỏa'
      });
    }

    await cacheService.invalidateDashboardStats();
    res.json({
      success: true,
      message: 'Cây đã được chuyển sang trạng thái REMOVED (Lưu trữ hồ sơ đốn hạ, bảo toàn chứng cứ số)'
    });
  };

  if (permitNumber || fellingReason) {
    Tree.archiveFelledTree(id, { permitNumber, fellingReason, approvedByOfficer }, onDone);
  } else {
    Tree.delete(id, onDone);
  }
};
