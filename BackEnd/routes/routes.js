import express from 'express';
import db from '../database/db.js';

const router = express.Router();

// 获取所有路线（含景点）
router.get('/', (req, res) => {
  const sql = `SELECT * FROM tour_routes ORDER BY sort_order, id`;
  db.all(sql, [], (err, routes) => {
    if (err) return res.status(500).json({ success: false, error: err.message });

    if (routes.length === 0) return res.json({ success: true, data: [] });

    // 获取每条路线的景点
    let pending = routes.length;
    routes.forEach(route => {
      db.all(
        `SELECT * FROM route_waypoints WHERE route_id = ? ORDER BY sort_order`,
        [route.id],
        (err, waypoints) => {
          route.waypoints = err ? [] : waypoints;
          if (--pending === 0) res.json({ success: true, data: routes });
        }
      );
    });
  });
});

// 获取单条路线
router.get('/:id', (req, res) => {
  db.get(`SELECT * FROM tour_routes WHERE id = ?`, [req.params.id], (err, route) => {
    if (err) return res.status(500).json({ success: false, error: err.message });
    if (!route) return res.status(404).json({ success: false, error: '路线不存在' });

    db.all(
      `SELECT * FROM route_waypoints WHERE route_id = ? ORDER BY sort_order`,
      [route.id],
      (err, waypoints) => {
        route.waypoints = err ? [] : waypoints;
        res.json({ success: true, data: route });
      }
    );
  });
});

// 创建路线
router.post('/', (req, res) => {
  const { name, description, duration, distance, waypoints = [] } = req.body;

  if (!name) return res.status(400).json({ success: false, error: '路线名称不能为空' });

  db.run(
    `INSERT INTO tour_routes (name, description, duration, distance) VALUES (?, ?, ?, ?)`,
    [name, description || '', duration || '', distance || ''],
    function (err) {
      if (err) return res.status(500).json({ success: false, error: err.message });

      const routeId = this.lastID;

      if (waypoints.length === 0) {
        return res.json({ success: true, data: { id: routeId } });
      }

      // 批量插入景点
      let done = 0;
      waypoints.forEach((wp, index) => {
        db.run(
          `INSERT INTO route_waypoints (route_id, attraction_id, name, latitude, longitude, description, arrival_radius, sort_order)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          [routeId, wp.attraction_id || null, wp.name, wp.latitude, wp.longitude, wp.description || '', wp.arrival_radius || 20, index],
          (err) => {
            if (++done === waypoints.length) {
              res.json({ success: true, data: { id: routeId } });
            }
          }
        );
      });
    }
  );
});

// 更新路线
router.put('/:id', (req, res) => {
  const { name, description, duration, distance, waypoints } = req.body;
  const { id } = req.params;

  db.run(
    `UPDATE tour_routes SET name=?, description=?, duration=?, distance=?, updated_at=CURRENT_TIMESTAMP WHERE id=?`,
    [name, description || '', duration || '', distance || '', id],
    function (err) {
      if (err) return res.status(500).json({ success: false, error: err.message });
      if (this.changes === 0) return res.status(404).json({ success: false, error: '路线不存在' });

      if (!waypoints) return res.json({ success: true });

      // 删除旧景点，重新插入
      db.run(`DELETE FROM route_waypoints WHERE route_id = ?`, [id], (err) => {
        if (err) return res.status(500).json({ success: false, error: err.message });
        if (waypoints.length === 0) return res.json({ success: true });

        let done = 0;
        waypoints.forEach((wp, index) => {
          db.run(
            `INSERT INTO route_waypoints (route_id, attraction_id, name, latitude, longitude, description, arrival_radius, sort_order)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
            [id, wp.attraction_id || null, wp.name, wp.latitude, wp.longitude, wp.description || '', wp.arrival_radius || 20, index],
            () => { if (++done === waypoints.length) res.json({ success: true }); }
          );
        });
      });
    }
  );
});

// 删除路线
router.delete('/:id', (req, res) => {
  db.run(`DELETE FROM tour_routes WHERE id = ?`, [req.params.id], function (err) {
    if (err) return res.status(500).json({ success: false, error: err.message });
    if (this.changes === 0) return res.status(404).json({ success: false, error: '路线不存在' });
    res.json({ success: true });
  });
});

// 距离计算
router.post('/calculate-distance', (req, res) => {
  const { lat1, lon1, lat2, lon2 } = req.body;
  if (!lat1 || !lon1 || !lat2 || !lon2)
    return res.status(400).json({ success: false, error: '缺少坐标参数' });

  const R = 6371000;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.sin(dLon / 2) ** 2;
  const distance = R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  res.json({ success: true, data: { distance: Math.round(distance), distanceKm: (distance / 1000).toFixed(2) } });
});

export default router;
