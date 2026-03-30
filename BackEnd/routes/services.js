import express from 'express';
import db from '../database/db.js';

const router = express.Router();

function allAsync(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.all(sql, params, (err, rows) => {
      if (err) reject(err);
      else resolve(rows);
    });
  });
}

function normalizeLimit(value, fallback = 8) {
  const limit = Number(value);
  return Number.isFinite(limit) && limit > 0 ? limit : fallback;
}

function buildLikeParams(keyword, count) {
  return Array.from({ length: count }, () => `%${keyword}%`);
}

async function searchAttractions(keyword, limit) {
  const hasKeyword = Boolean(keyword);
  const sql = hasKeyword
    ? `
      SELECT id, name, description, category, image_url, latitude, longitude
      FROM attractions
      WHERE name LIKE ? OR description LIKE ? OR category LIKE ?
      ORDER BY updated_at DESC, id DESC
      LIMIT ?
    `
    : `
      SELECT id, name, description, category, image_url, latitude, longitude
      FROM attractions
      ORDER BY updated_at DESC, id DESC
      LIMIT ?
    `;
  const params = hasKeyword ? [...buildLikeParams(keyword, 3), limit] : [limit];
  const rows = await allAsync(sql, params);

  return rows.map((row) => ({
    id: row.id,
    type: 'attraction',
    name: row.name,
    subtitle: row.category || '校园景点',
    description: row.description,
    image_url: row.image_url,
    latitude: Number(row.latitude),
    longitude: Number(row.longitude)
  }));
}

async function searchParking(keyword, limit) {
  const hasKeyword = Boolean(keyword);
  const sql = hasKeyword
    ? `
      SELECT id, name, description, fee, total_spaces, available_spaces, latitude, longitude
      FROM parking_lots
      WHERE name LIKE ? OR description LIKE ? OR fee LIKE ?
      ORDER BY available_spaces DESC, id ASC
      LIMIT ?
    `
    : `
      SELECT id, name, description, fee, total_spaces, available_spaces, latitude, longitude
      FROM parking_lots
      ORDER BY available_spaces DESC, id ASC
      LIMIT ?
    `;
  const params = hasKeyword ? [...buildLikeParams(keyword, 3), limit] : [limit];
  const rows = await allAsync(sql, params);

  return rows.map((row) => ({
    id: row.id,
    type: 'parking',
    name: row.name,
    subtitle: `${row.available_spaces}/${row.total_spaces} 余位${row.fee ? ` · ${row.fee}` : ''}`,
    description: row.description,
    latitude: Number(row.latitude),
    longitude: Number(row.longitude)
  }));
}

async function searchDormitories(keyword, limit) {
  const hasKeyword = Boolean(keyword);
  const sql = hasKeyword
    ? `
      SELECT id, name, area, description, contact_phone, latitude, longitude
      FROM dormitories
      WHERE name LIKE ? OR area LIKE ? OR description LIKE ?
      ORDER BY id ASC
      LIMIT ?
    `
    : `
      SELECT id, name, area, description, contact_phone, latitude, longitude
      FROM dormitories
      ORDER BY id ASC
      LIMIT ?
    `;
  const params = hasKeyword ? [...buildLikeParams(keyword, 3), limit] : [limit];
  const rows = await allAsync(sql, params);

  return rows.map((row) => ({
    id: row.id,
    type: 'dormitory',
    name: row.name,
    subtitle: `${row.area || '宿舍区'}${row.contact_phone ? ` · ${row.contact_phone}` : ''}`,
    description: row.description,
    latitude: Number(row.latitude),
    longitude: Number(row.longitude)
  }));
}

router.get('/quick-access', (req, res) => {
  res.json({
    success: true,
    data: [
      {
        type: 'parking',
        label: '停车场',
        description: '快速查看剩余车位与停车位置'
      },
      {
        type: 'dormitory',
        label: '宿舍',
        description: '检索宿舍区域、联系方式与地图位置'
      }
    ]
  });
});

router.get('/search', async (req, res) => {
  const keyword = (req.query.keyword || '').toString().trim();
  const type = (req.query.type || 'all').toString().trim();
  const limit = normalizeLimit(req.query.limit);

  try {
    const [attractions, parking, dormitory] = await Promise.all([
      type === 'all' || type === 'attraction' ? searchAttractions(keyword, limit) : Promise.resolve([]),
      type === 'all' || type === 'parking' ? searchParking(keyword, limit) : Promise.resolve([]),
      type === 'all' || type === 'dormitory' ? searchDormitories(keyword, limit) : Promise.resolve([])
    ]);

    const all = [...attractions, ...parking, ...dormitory].slice(0, limit * 2);
    const total = attractions.length + parking.length + dormitory.length;
    const summary = keyword
      ? `已为“${keyword}”检索到 ${total} 条结果，其中景点 ${attractions.length} 条、停车 ${parking.length} 条、宿舍 ${dormitory.length} 条。`
      : '这里展示校园中最常用的服务和地点，未来可以继续向这里扩展更多功能入口。';

    res.json({
      success: true,
      keyword,
      type,
      summary,
      data: {
        all,
        attraction: attractions,
        parking,
        dormitory
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

export default router;
