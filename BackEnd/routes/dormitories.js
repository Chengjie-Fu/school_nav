import express from 'express';
import db from '../database/db.js';

const router = express.Router();

function toResponseItem(row) {
  return {
    id: row.id,
    name: row.name,
    area: row.area,
    latitude: Number(row.latitude),
    longitude: Number(row.longitude),
    description: row.description,
    contactPhone: row.contact_phone
  };
}

function parseDormitoryPayload(body) {
  const payload = {
    name: (body.name || '').toString().trim(),
    area: (body.area || '').toString().trim(),
    latitude: Number(body.latitude),
    longitude: Number(body.longitude),
    description: (body.description || '').toString().trim(),
    contactPhone: (body.contactPhone || body.contact_phone || '').toString().trim()
  };

  if (!payload.name) {
    return { error: 'Dormitory name is required' };
  }
  if (Number.isNaN(payload.latitude) || Number.isNaN(payload.longitude)) {
    return { error: 'Latitude and longitude must be valid numbers' };
  }

  return { payload };
}

// Dropdown options for dormitory selector.
router.get('/options', (req, res) => {
  db.all(
    `
      SELECT id, name, area, latitude, longitude, description, contact_phone
      FROM dormitories
      ORDER BY name COLLATE NOCASE
    `,
    [],
    (err, rows) => {
      if (err) {
        return res.status(500).json({ success: false, error: err.message });
      }

      res.json({
        success: true,
        count: rows.length,
        data: rows.map((row) => toResponseItem(row))
      });
    }
  );
});

// Search dormitories (for fuzzy query when needed).
router.get('/', (req, res) => {
  const keyword = (req.query.keyword || '').toString().trim();
  const requestedLimit = Number(req.query.limit);
  const hasLimit = Number.isFinite(requestedLimit) && requestedLimit > 0;

  const sql = keyword
    ? `
      SELECT * FROM dormitories
      WHERE name LIKE ? OR area LIKE ? OR description LIKE ?
      ORDER BY id
    `
    : 'SELECT * FROM dormitories ORDER BY id';

  const params = keyword ? [`%${keyword}%`, `%${keyword}%`, `%${keyword}%`] : [];

  db.all(sql, params, (err, rows) => {
    if (err) {
      return res.status(500).json({ success: false, error: err.message });
    }

    const data = rows.map((row) => toResponseItem(row));
    const finalData = hasLimit ? data.slice(0, requestedLimit) : data;

    res.json({
      success: true,
      count: finalData.length,
      data: finalData
    });
  });
});

router.post('/', (req, res) => {
  const { payload, error } = parseDormitoryPayload(req.body || {});
  if (error) {
    return res.status(400).json({ success: false, error });
  }

  db.run(
    `
      INSERT INTO dormitories (name, area, latitude, longitude, description, contact_phone)
      VALUES (?, ?, ?, ?, ?, ?)
    `,
    [
      payload.name,
      payload.area,
      payload.latitude,
      payload.longitude,
      payload.description,
      payload.contactPhone
    ],
    function (err) {
      if (err) {
        return res.status(500).json({ success: false, error: err.message });
      }

      res.json({ success: true, data: { id: this.lastID } });
    }
  );
});

router.put('/:id', (req, res) => {
  const { payload, error } = parseDormitoryPayload(req.body || {});
  if (error) {
    return res.status(400).json({ success: false, error });
  }

  db.run(
    `
      UPDATE dormitories
      SET name = ?, area = ?, latitude = ?, longitude = ?, description = ?, contact_phone = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `,
    [
      payload.name,
      payload.area,
      payload.latitude,
      payload.longitude,
      payload.description,
      payload.contactPhone,
      req.params.id
    ],
    function (err) {
      if (err) {
        return res.status(500).json({ success: false, error: err.message });
      }
      if (this.changes === 0) {
        return res.status(404).json({ success: false, error: 'Dormitory not found' });
      }

      res.json({ success: true, message: 'Dormitory updated' });
    }
  );
});

router.delete('/:id', (req, res) => {
  db.run('DELETE FROM dormitories WHERE id = ?', [req.params.id], function (err) {
    if (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
    if (this.changes === 0) {
      return res.status(404).json({ success: false, error: 'Dormitory not found' });
    }

    res.json({ success: true, message: 'Dormitory deleted' });
  });
});

router.get('/:id', (req, res) => {
  db.get('SELECT * FROM dormitories WHERE id = ?', [req.params.id], (err, row) => {
    if (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
    if (!row) {
      return res.status(404).json({ success: false, error: 'Dormitory not found' });
    }

    res.json({
      success: true,
      data: toResponseItem(row)
    });
  });
});

export default router;
