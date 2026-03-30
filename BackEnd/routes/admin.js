import express from 'express';
import db from '../database/db.js';

const router = express.Router();

const ADMIN_USERNAME = 'admin';
const ADMIN_PASSWORD = 'admin123';

const getCount = (sql) =>
  new Promise((resolve, reject) => {
    db.get(sql, [], (err, row) => {
      if (err) reject(err);
      else resolve(row?.total || 0);
    });
  });

router.post('/login', (req, res) => {
  const { username, password } = req.body;

  if (username === ADMIN_USERNAME && password === ADMIN_PASSWORD) {
    res.json({
      success: true,
      message: '登录成功',
      data: {
        username,
        token: `admin-token-${Date.now()}`
      }
    });
  } else {
    res.status(401).json({
      success: false,
      error: '用户名或密码错误'
    });
  }
});

router.get('/stats', async (req, res) => {
  try {
    const [totalAttractions, totalComments, totalDormitories, totalParkingLots, totalRoutes] =
      await Promise.all([
        getCount('SELECT COUNT(*) AS total FROM attractions'),
        getCount('SELECT COUNT(*) AS total FROM comments'),
        getCount('SELECT COUNT(*) AS total FROM dormitories'),
        getCount('SELECT COUNT(*) AS total FROM parking_lots'),
        getCount('SELECT COUNT(*) AS total FROM tour_routes')
      ]);

    res.json({
      success: true,
      data: {
        totalAttractions,
        totalComments,
        totalDormitories,
        totalParkingLots,
        totalRoutes
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

export default router;
