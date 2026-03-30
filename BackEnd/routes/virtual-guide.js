import express from 'express';
import db from '../database/db.js';

const router = express.Router();

// 计算两点间距离（米）- 使用Haversine公式
function calculateDistance(lat1, lon1, lat2, lon2) {
  const R = 6371e3; // 地球半径（米）
  const φ1 = lat1 * Math.PI / 180;
  const φ2 = lat2 * Math.PI / 180;
  const Δφ = (lat2 - lat1) * Math.PI / 180;
  const Δλ = (lon2 - lon1) * Math.PI / 180;

  const a = Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
          Math.cos(φ1) * Math.cos(φ2) *
          Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return R * c; // 返回距离（米）
}

/**
 * 获取附近可触发的虚拟人讲解
 * GET /api/virtual-guide/nearby
 * Query: latitude, longitude, maxDistance=100 (米)
 */
router.get('/nearby', (req, res) => {
  const { latitude, longitude, maxDistance = 100 } = req.query;

  if (!latitude || !longitude) {
    return res.status(400).json({
      success: false,
      error: '缺少经纬度参数'
    });
  }

  const userLat = parseFloat(latitude);
  const userLon = parseFloat(longitude);
  const maxDist = parseFloat(maxDistance);

  // 获取所有有讲解内容的景点
  db.all(
    `SELECT id, name, latitude, longitude, description, category, image_url,
            guide_text, guide_audio_url, guide_duration, guide_trigger_distance
     FROM attractions
     WHERE guide_text IS NOT NULL AND guide_text != ''`,
    [],
    (err, attractions) => {
      if (err) {
        return res.status(500).json({ success: false, error: err.message });
      }

      // 计算距离并筛选
      const nearbyGuides = attractions
        .map(attraction => {
          const distance = calculateDistance(
            userLat, userLon,
            attraction.latitude, attraction.longitude
          );
          const triggerDistance = attraction.guide_trigger_distance || 50.0;

          return {
            ...attraction,
            distance,
            triggerDistance,
            canTrigger: distance <= triggerDistance
          };
        })
        .filter(guide => guide.distance <= maxDist) // 只返回一定范围内的
        .sort((a, b) => a.distance - b.distance);

      res.json({
        success: true,
        data: nearbyGuides,
        userLocation: { latitude: userLat, longitude: userLon }
      });
    }
  );
});

/**
 * 触发景点虚拟人讲解
 * POST /api/virtual-guide/trigger/:id
 * Body: { latitude, longitude } (可选，用于距离验证)
 */
router.post('/trigger/:id', (req, res) => {
  const attractionId = req.params.id;
  const { latitude, longitude } = req.body;

  db.get(
    `SELECT id, name, latitude, longitude, description, image_url,
            guide_text, guide_audio_url, guide_duration, guide_trigger_distance
     FROM attractions
     WHERE id = ? AND guide_text IS NOT NULL AND guide_text != ''`,
    [attractionId],
    (err, attraction) => {
      if (err) {
        return res.status(500).json({ success: false, error: err.message });
      }

      if (!attraction) {
        return res.status(404).json({
          success: false,
          error: '景点不存在或未配置虚拟人讲解'
        });
      }

      // 如果提供了位置，检查距离
      let distance = null;
      let canTrigger = true;

      if (latitude && longitude) {
        const userLat = parseFloat(latitude);
        const userLon = parseFloat(longitude);
        distance = calculateDistance(
          userLat, userLon,
          attraction.latitude, attraction.longitude
        );
        const triggerDistance = attraction.guide_trigger_distance || 50.0;
        canTrigger = distance <= triggerDistance;

        if (!canTrigger) {
          return res.status(400).json({
            success: false,
            error: '距离过远，无法触发讲解',
            data: {
              distance,
              triggerDistance,
              required: '请靠近景点以触发讲解'
            }
          });
        }
      }

      // 记录触发日志（可选）
      const logSql = `
        INSERT INTO guide_triggers (attraction_id, user_latitude, user_longitude, triggered_at)
        VALUES (?, ?, ?, CURRENT_TIMESTAMP)
      `;
      db.run(logSql, [attractionId, latitude || null, longitude || null]);

      // 返回讲解信息
      res.json({
        success: true,
        data: {
          attraction: {
            id: attraction.id,
            name: attraction.name,
            image_url: attraction.image_url
          },
          guide: {
            text: attraction.guide_text,
            audio_url: attraction.guide_audio_url,
            duration: attraction.guide_duration || 30, // 默认30秒
            estimated_duration_seconds: attraction.guide_duration || 30
          },
          distance,
          triggered_at: new Date().toISOString()
        }
      });
    }
  );
});

/**
 * 更新景点讲解内容（管理员用）
 * PUT /api/virtual-guide/:id
 */
router.put('/:id', (req, res) => {
  const attractionId = req.params.id;
  const { guide_text, guide_duration, guide_trigger_distance } = req.body;

  if (!guide_text) {
    return res.status(400).json({
      success: false,
      error: '讲解文本不能为空'
    });
  }

  const sql = `
    UPDATE attractions
    SET guide_text = ?,
        guide_duration = ?,
        guide_trigger_distance = ?,
        updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `;

  db.run(
    sql,
    [
      guide_text,
      guide_duration || 30,
      guide_trigger_distance || 50.0,
      attractionId
    ],
    function(err) {
      if (err) {
        return res.status(500).json({ success: false, error: err.message });
      }

      if (this.changes === 0) {
        return res.status(404).json({
          success: false,
          error: '景点不存在'
        });
      }

      res.json({
        success: true,
        message: '讲解内容更新成功',
        data: { id: attractionId }
      });
    }
  );
});

/**
 * 获取虚拟人物角色列表
 * GET /api/virtual-guide/characters
 * 返回预设的虚拟人角色信息
 */
router.get('/characters', (req, res) => {
  const characters = [
    {
      id: 'guide_xiaoming',
      name: '校园小助手-小明',
      description: '活泼开朗的校园向导，熟悉校园各个角落',
      avatar: '/assets/avatars/xiaoming.png',
      voice: 'zh-CN-female-1',
      default: true
    },
    {
      id: 'professor_wang',
      name: '王教授',
      description: '资深历史教授，讲述校园历史典故',
      avatar: '/assets/avatars/professor.png',
      voice: 'zh-CN-male-1',
      default: false
    },
    {
      id: 'student_li',
      name: '学生小李',
      description: '在校学生，分享实用校园生活 tips',
      avatar: '/assets/avatars/student.png',
      voice: 'zh-CN-female-2',
      default: false
    }
  ];

  res.json({
    success: true,
    data: characters
  });
});

export default router;