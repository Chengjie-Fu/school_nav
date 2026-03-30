import express from 'express';
import multer from 'multer';
import { existsSync, mkdirSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';
import db from '../database/db.js';

const router = express.Router();
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const uploadDir = join(__dirname, '..', 'uploads');

if (!existsSync(uploadDir)) {
  mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const safeName = file.originalname.replace(/\s+/g, '-');
    cb(null, `comment-${Date.now()}-${safeName}`);
  }
});

const upload = multer({ storage });

router.get('/', (req, res) => {
  const attractionId = Number(req.query.attractionId);
  const limit = Number(req.query.limit) > 0 ? Number(req.query.limit) : 20;
  const useFilter = Number.isFinite(attractionId) && attractionId > 0;

  const sql = `
    SELECT
      comments.id,
      comments.attraction_id,
      comments.user_name,
      comments.content,
      comments.image_url,
      comments.rating,
      comments.created_at,
      attractions.name AS attraction_name
    FROM comments
    LEFT JOIN attractions ON attractions.id = comments.attraction_id
    ${useFilter ? 'WHERE comments.attraction_id = ?' : ''}
    ORDER BY comments.created_at DESC
    LIMIT ?
  `;

  const params = useFilter ? [attractionId, limit] : [limit];

  db.all(sql, params, (err, rows) => {
    if (err) {
      return res.status(500).json({ success: false, error: err.message });
    }

    res.json({
      success: true,
      count: rows.length,
      data: rows
    });
  });
});

router.post('/', upload.single('image'), (req, res) => {
  const attractionId = Number(req.body.attractionId);
  const userName = (req.body.userName || '访客').toString().trim();
  const content = (req.body.content || '').toString().trim();
  const rating = req.body.rating ? Number(req.body.rating) : null;
  const imageUrl = req.file ? `/uploads/${req.file.filename}` : null;

  if (!Number.isFinite(attractionId) || attractionId <= 0) {
    return res.status(400).json({ success: false, error: '请选择关联景点' });
  }

  if (!content) {
    return res.status(400).json({ success: false, error: '评论内容不能为空' });
  }

  db.run(
    `
      INSERT INTO comments (attraction_id, user_name, content, rating, image_url)
      VALUES (?, ?, ?, ?, ?)
    `,
    [attractionId, userName || '访客', content, rating, imageUrl],
    function (err) {
      if (err) {
        return res.status(500).json({ success: false, error: err.message });
      }

      res.json({
        success: true,
        data: {
          id: this.lastID,
          attraction_id: attractionId,
          user_name: userName || '访客',
          content,
          rating,
          image_url: imageUrl
        }
      });
    }
  );
});

export default router;
