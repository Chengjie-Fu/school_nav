import express from 'express';
import multer from 'multer';
import db from '../database/db.js';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const router = express.Router();
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// 配置文件上传
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, join(__dirname, '..', 'uploads'));
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, uniqueSuffix + '-' + file.originalname);
  }
});
const upload = multer({ storage });

// 获取所有景点
router.get('/', (req, res) => {
  db.all('SELECT * FROM attractions ORDER BY created_at DESC', [], (err, rows) => {
    if (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
    res.json({ success: true, data: rows });
  });
});

// 获取单个景点
router.get('/:id', (req, res) => {
  db.get('SELECT * FROM attractions WHERE id = ?', [req.params.id], (err, row) => {
    if (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
    if (!row) {
      return res.status(404).json({ success: false, error: '景点不存在' });
    }
    res.json({ success: true, data: row });
  });
});

// 创建景点
router.post('/', upload.single('image'), (req, res) => {
  const { name, latitude, longitude, description, category } = req.body;
  const image_url = req.file ? `/uploads/${req.file.filename}` : null;

  const sql = `
    INSERT INTO attractions (name, latitude, longitude, description, category, image_url)
    VALUES (?, ?, ?, ?, ?, ?)
  `;

  db.run(sql, [name, latitude, longitude, description, category, image_url], function(err) {
    if (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
    res.json({ success: true, data: { id: this.lastID } });
  });
});

// 更新景点
router.put('/:id', upload.single('image'), (req, res) => {
  const { name, latitude, longitude, description, category } = req.body;
  const image_url = req.file ? `/uploads/${req.file.filename}` : undefined;

  let sql = `UPDATE attractions SET name = ?, latitude = ?, longitude = ?, description = ?, category = ?, updated_at = CURRENT_TIMESTAMP`;
  const params = [name, latitude, longitude, description, category];

  if (image_url) {
    sql += `, image_url = ?`;
    params.push(image_url);
  }

  sql += ` WHERE id = ?`;
  params.push(req.params.id);

  db.run(sql, params, function(err) {
    if (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
    res.json({ success: true, message: '更新成功' });
  });
});

// 删除景点
router.delete('/:id', (req, res) => {
  db.run('DELETE FROM attractions WHERE id = ?', [req.params.id], function(err) {
    if (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
    res.json({ success: true, message: '删除成功' });
  });
});

export default router;

