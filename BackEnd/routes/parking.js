import express from 'express';
import db from '../database/db.js';

const router = express.Router();

function toRadians(value) {
  return (value * Math.PI) / 180;
}

function calculateDistanceMeters(lat1, lon1, lat2, lon2) {
  const earthRadius = 6371000;
  const dLat = toRadians(lat2 - lat1);
  const dLon = toRadians(lon2 - lon1);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRadians(lat1)) *
      Math.cos(toRadians(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return earthRadius * c;
}

function toResponseItem(row, reference = null) {
  const totalSpaces = Number(row.total_spaces || 0);
  const availableSpaces = Number(row.available_spaces || 0);

  const item = {
    id: row.id,
    name: row.name,
    latitude: Number(row.latitude),
    longitude: Number(row.longitude),
    totalSpaces,
    availableSpaces,
    fee: row.fee,
    description: row.description,
    occupancyRate: totalSpaces > 0 ? Number((((totalSpaces - availableSpaces) / totalSpaces) * 100).toFixed(1)) : 0
  };

  if (reference) {
    item.distanceMeters = Math.round(
      calculateDistanceMeters(reference.latitude, reference.longitude, item.latitude, item.longitude)
    );
    item.distanceKm = Number((item.distanceMeters / 1000).toFixed(2));
  }

  return item;
}

function parseParkingPayload(body) {
  const payload = {
    name: (body.name || '').toString().trim(),
    latitude: Number(body.latitude),
    longitude: Number(body.longitude),
    totalSpaces: Number(body.totalSpaces ?? body.total_spaces),
    availableSpaces: Number(body.availableSpaces ?? body.available_spaces),
    fee: (body.fee || '').toString().trim(),
    description: (body.description || '').toString().trim()
  };

  if (!payload.name) {
    return { error: 'Parking lot name is required' };
  }
  if (Number.isNaN(payload.latitude) || Number.isNaN(payload.longitude)) {
    return { error: 'Latitude and longitude must be valid numbers' };
  }
  if (
    Number.isNaN(payload.totalSpaces) ||
    Number.isNaN(payload.availableSpaces) ||
    payload.totalSpaces < 0 ||
    payload.availableSpaces < 0
  ) {
    return { error: 'totalSpaces and availableSpaces must be non-negative numbers' };
  }

  return { payload };
}

// Dropdown options for parking selector.
router.get('/options', (req, res) => {
  db.all(
    `
      SELECT id, name, latitude, longitude, total_spaces, available_spaces, fee, description
      FROM parking_lots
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

// List all parking lots from database, supports keyword search.
router.get('/', (req, res) => {
  const keyword = (req.query.keyword || '').toString().trim();

  const sql = keyword
    ? `
      SELECT * FROM parking_lots
      WHERE name LIKE ? OR description LIKE ?
      ORDER BY id
    `
    : 'SELECT * FROM parking_lots ORDER BY id';

  const params = keyword ? [`%${keyword}%`, `%${keyword}%`] : [];

  db.all(sql, params, (err, rows) => {
    if (err) {
      return res.status(500).json({ success: false, error: err.message });
    }

    const data = rows.map((row) => toResponseItem(row));
    res.json({
      success: true,
      count: data.length,
      data
    });
  });
});

router.post('/', (req, res) => {
  const { payload, error } = parseParkingPayload(req.body || {});
  if (error) {
    return res.status(400).json({ success: false, error });
  }

  db.run(
    `
      INSERT INTO parking_lots (name, latitude, longitude, total_spaces, available_spaces, fee, description)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `,
    [
      payload.name,
      payload.latitude,
      payload.longitude,
      payload.totalSpaces,
      payload.availableSpaces,
      payload.fee,
      payload.description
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
  const { payload, error } = parseParkingPayload(req.body || {});
  if (error) {
    return res.status(400).json({ success: false, error });
  }

  db.run(
    `
      UPDATE parking_lots
      SET name = ?, latitude = ?, longitude = ?, total_spaces = ?, available_spaces = ?, fee = ?, description = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `,
    [
      payload.name,
      payload.latitude,
      payload.longitude,
      payload.totalSpaces,
      payload.availableSpaces,
      payload.fee,
      payload.description,
      req.params.id
    ],
    function (err) {
      if (err) {
        return res.status(500).json({ success: false, error: err.message });
      }
      if (this.changes === 0) {
        return res.status(404).json({ success: false, error: 'Parking lot not found' });
      }

      res.json({ success: true, message: 'Parking lot updated' });
    }
  );
});

router.delete('/:id', (req, res) => {
  db.run('DELETE FROM parking_lots WHERE id = ?', [req.params.id], function (err) {
    if (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
    if (this.changes === 0) {
      return res.status(404).json({ success: false, error: 'Parking lot not found' });
    }

    res.json({ success: true, message: 'Parking lot deleted' });
  });
});

router.get('/:id(\\d+)', (req, res) => {
  db.get('SELECT * FROM parking_lots WHERE id = ?', [req.params.id], (err, row) => {
    if (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
    if (!row) {
      return res.status(404).json({ success: false, error: 'Parking lot not found' });
    }

    res.json({ success: true, data: toResponseItem(row) });
  });
});

// Locate nearby parking lots by target coordinate.
router.get('/nearby', (req, res) => {
  const { latitude, longitude, limit = 5 } = req.query;

  if (latitude === undefined || longitude === undefined) {
    return res.status(400).json({
      success: false,
      error: 'Missing latitude or longitude'
    });
  }

  const lat = Number(latitude);
  const lng = Number(longitude);
  const maxItems = Number(limit) > 0 ? Number(limit) : 5;

  if (Number.isNaN(lat) || Number.isNaN(lng)) {
    return res.status(400).json({
      success: false,
      error: 'Invalid latitude or longitude'
    });
  }

  db.all('SELECT * FROM parking_lots ORDER BY id', [], (err, rows) => {
    if (err) {
      return res.status(500).json({ success: false, error: err.message });
    }

    const ranked = rows
      .map((row) => toResponseItem(row, { latitude: lat, longitude: lng }))
      .sort((a, b) => {
        if (a.distanceMeters === b.distanceMeters) {
          return b.availableSpaces - a.availableSpaces;
        }
        return a.distanceMeters - b.distanceMeters;
      })
      .slice(0, maxItems);

    res.json({
      success: true,
      reference: { latitude: lat, longitude: lng },
      count: ranked.length,
      data: ranked
    });
  });
});

export default router;

