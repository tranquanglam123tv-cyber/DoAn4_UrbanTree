const dbAdapter = require('../config/dbAdapter');

/**
 * 🛣️ ROUTE & ZONE CONTROLLER (Wave 2.2 Data Alignment -> G2.5 dbAdapter)
 */

exports.getAllRoutes = async (req, res) => {
  const query = `
    SELECT 
      r.id,
      r.zone_id AS zoneId,
      r.code,
      r.name,
      r.description,
      r.start_point AS startPoint,
      r.end_point AS endPoint,
      r.total_trees_count AS totalTreesCount,
      r.status,
      z.name AS zoneName,
      z.code AS zoneCode
    FROM routes r
    LEFT JOIN operational_zones z ON r.zone_id = z.id
    ORDER BY r.code ASC
  `;

  try {
    const rows = await dbAdapter.all(query, []);
    res.json({ success: true, total: rows.length, data: rows });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Lỗi truy vấn danh mục tuyến đường', error: err.message });
  }
};

exports.getAllOperationalZones = async (req, res) => {
  const query = `
    SELECT 
      id,
      code,
      name,
      district,
      description,
      boundary_geometry AS boundaryGeometry,
      status
    FROM operational_zones
    ORDER BY code ASC
  `;

  try {
    const rows = await dbAdapter.all(query, []);
    res.json({ success: true, total: rows.length, data: rows });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Lỗi truy vấn danh mục địa bàn vận hành', error: err.message });
  }
};

