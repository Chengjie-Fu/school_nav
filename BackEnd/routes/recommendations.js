import express from 'express';
import db from '../database/db.js';

const router = express.Router();

// 计算两点之间的距离（Haversine公式）
function calculateDistance(lat1, lon1, lat2, lon2) {
  const R = 6371; // 地球半径（公里）
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c; // 返回距离（公里）
}

// 获取附近景点推荐
router.get('/nearby', (req, res) => {
  const { latitude, longitude, limit = 5 } = req.query;

  if (!latitude || !longitude) {
    return res.status(400).json({
      success: false,
      error: '缺少经纬度参数'
    });
  }

  const userLat = parseFloat(latitude);
  const userLon = parseFloat(longitude);

  // 获取所有景点
  db.all('SELECT * FROM attractions', [], (err, attractions) => {
    if (err) {
      return res.status(500).json({ success: false, error: err.message });
    }

    // 计算距离并排序
    const attractionsWithDistance = attractions.map(attraction => ({
      ...attraction,
      distance: calculateDistance(
        userLat,
        userLon,
        attraction.latitude,
        attraction.longitude
      )
    }));

    // 按距离排序并取前N个
    const nearbyAttractions = attractionsWithDistance
      .sort((a, b) => a.distance - b.distance)
      .slice(0, parseInt(limit));

    res.json({
      success: true,
      data: nearbyAttractions,
      userLocation: { latitude: userLat, longitude: userLon }
    });
  });
});

export default router;
