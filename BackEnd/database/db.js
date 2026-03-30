import sqlite3 from 'sqlite3';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const db = new sqlite3.Database(join(__dirname, '..', 'campus.db'), (err) => {
  if (err) {
    console.error('Database connection failed:', err);
  } else {
    console.log('Database connected.');
  }
});

db.run('PRAGMA foreign_keys = ON');

const runAsync = (sql, params = []) =>
  new Promise((resolve, reject) => {
    db.run(sql, params, function (err) {
      if (err) reject(err);
      else resolve(this);
    });
  });

const getAsync = (sql, params = []) =>
  new Promise((resolve, reject) => {
    db.get(sql, params, (err, row) => {
      if (err) reject(err);
      else resolve(row);
    });
  });

const allAsync = (sql, params = []) =>
  new Promise((resolve, reject) => {
    db.all(sql, params, (err, rows) => {
      if (err) reject(err);
      else resolve(rows);
    });
  });

const createAttractionsTable = () =>
  runAsync(`
    CREATE TABLE IF NOT EXISTS attractions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      latitude REAL NOT NULL,
      longitude REAL NOT NULL,
      description TEXT,
      category TEXT,
      image_url TEXT,
      audio_url TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

const addColumnIfMissing = async (tableName, columnName, columnDef) => {
  const row = await getAsync(
    `SELECT name FROM pragma_table_info('${tableName}') WHERE name = ?`,
    [columnName]
  );
  if (!row) {
    await runAsync(`ALTER TABLE ${tableName} ADD COLUMN ${columnDef}`);
  }
};

const addVirtualGuideColumns = async () => {
  await addColumnIfMissing('attractions', 'guide_text', 'guide_text TEXT');
  await addColumnIfMissing('attractions', 'guide_audio_url', 'guide_audio_url TEXT');
  await addColumnIfMissing('attractions', 'guide_duration', 'guide_duration INTEGER');
  await addColumnIfMissing(
    'attractions',
    'guide_trigger_distance',
    'guide_trigger_distance REAL DEFAULT 50.0'
  );
};

const addCommentColumns = async () => {
  await addColumnIfMissing('comments', 'image_url', 'image_url TEXT');
};

const createCommentsTable = () =>
  runAsync(`
    CREATE TABLE IF NOT EXISTS comments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      attraction_id INTEGER NOT NULL,
      user_name TEXT,
      content TEXT NOT NULL,
      image_url TEXT,
      rating INTEGER CHECK(rating >= 1 AND rating <= 5),
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (attraction_id) REFERENCES attractions(id) ON DELETE CASCADE
    )
  `);

const createGuideTriggersTable = () =>
  runAsync(`
    CREATE TABLE IF NOT EXISTS guide_triggers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      attraction_id INTEGER NOT NULL,
      user_latitude REAL,
      user_longitude REAL,
      triggered_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (attraction_id) REFERENCES attractions(id) ON DELETE CASCADE
    )
  `);

const createRoutesTable = () =>
  runAsync(`
    CREATE TABLE IF NOT EXISTS tour_routes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      description TEXT,
      duration TEXT,
      distance TEXT,
      is_active INTEGER DEFAULT 1,
      sort_order INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

const createRouteWaypointsTable = () =>
  runAsync(`
    CREATE TABLE IF NOT EXISTS route_waypoints (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      route_id INTEGER NOT NULL,
      attraction_id INTEGER,
      name TEXT NOT NULL,
      latitude REAL NOT NULL,
      longitude REAL NOT NULL,
      description TEXT,
      arrival_radius INTEGER DEFAULT 20,
      sort_order INTEGER DEFAULT 0,
      FOREIGN KEY (route_id) REFERENCES tour_routes(id) ON DELETE CASCADE
    )
  `);

const createDormitoriesTable = () =>
  runAsync(`
    CREATE TABLE IF NOT EXISTS dormitories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      area TEXT,
      latitude REAL NOT NULL,
      longitude REAL NOT NULL,
      description TEXT,
      contact_phone TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

const createParkingLotsTable = () =>
  runAsync(`
    CREATE TABLE IF NOT EXISTS parking_lots (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      latitude REAL NOT NULL,
      longitude REAL NOT NULL,
      total_spaces INTEGER NOT NULL DEFAULT 0,
      available_spaces INTEGER NOT NULL DEFAULT 0,
      fee TEXT,
      description TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

const seedDormitories = async () => {
  const result = await getAsync('SELECT COUNT(1) AS count FROM dormitories');
  if ((result?.count || 0) > 0) return;

  const items = [
    ['新生1号宿舍', '北区', 39.90551, 116.40621, '靠近北门，办理入住集中点。', '010-88880001'],
    ['新生2号宿舍', '北区', 39.90512, 116.40756, '临近生活服务中心，配有自习室。', '010-88880002'],
    ['新生3号宿舍', '东区', 39.90437, 116.40963, '靠近教学楼和食堂，步行约8分钟。', '010-88880003'],
    ['新生4号宿舍', '东区', 39.90388, 116.41024, '靠近体育馆，适合运动爱好者。', '010-88880004']
  ];

  for (const item of items) {
    await runAsync(
      `
      INSERT INTO dormitories (name, area, latitude, longitude, description, contact_phone)
      VALUES (?, ?, ?, ?, ?, ?)
      `,
      item
    );
  }
};

const seedParkingLots = async () => {
  const result = await getAsync('SELECT COUNT(1) AS count FROM parking_lots');
  if ((result?.count || 0) > 0) return;

  const items = [
    ['北门停车场', 39.90578, 116.40691, 220, 61, '5元/小时', '离新生报到点最近，步行约5分钟。'],
    ['图书馆停车场', 39.90496, 116.40862, 140, 27, '4元/小时', '适合陪同办理校园卡的家长。'],
    ['体育馆停车场', 39.90335, 116.40598, 180, 83, '3元/小时', '车位较多，节假日可临停。'],
    ['东门停车场', 39.90511, 116.41006, 260, 112, '6元/小时', '适合从东门进校车辆。']
  ];

  for (const item of items) {
    await runAsync(
      `
      INSERT INTO parking_lots (name, latitude, longitude, total_spaces, available_spaces, fee, description)
      VALUES (?, ?, ?, ?, ?, ?, ?)
      `,
      item
    );
  }
};

const seedComments = async () => {
  const result = await getAsync('SELECT COUNT(1) AS count FROM comments');
  if ((result?.count || 0) > 0) return;

  const attractions = await allAsync(
    'SELECT id FROM attractions ORDER BY updated_at DESC, id DESC LIMIT 3'
  );
  if (!attractions.length) return;

  const contents = [
    '地图和推荐区搭配很好用，第一次来学校也能快速找到重点位置。',
    '评论区能上传图片之后更直观了，适合给新生做踩点参考。',
    '服务入口很方便，希望以后继续把更多校园功能接进来。'
  ];

  for (const [index, attraction] of attractions.entries()) {
    await runAsync(
      `
        INSERT INTO comments (attraction_id, user_name, content, rating)
        VALUES (?, ?, ?, ?)
      `,
      [attraction.id, `访客${index + 1}`, contents[index % contents.length], 5]
    );
  }
};

export const initDatabase = async () => {
  try {
    await createAttractionsTable();
    await createCommentsTable();
    await addCommentColumns();
    await createGuideTriggersTable();
    await addVirtualGuideColumns();
    await createRoutesTable();
    await createRouteWaypointsTable();
    await createDormitoriesTable();
    await createParkingLotsTable();
    await seedDormitories();
    await seedParkingLots();
    await seedComments();
    console.log('Database initialized.');
  } catch (err) {
    console.error('Database initialization failed:', err);
    throw err;
  }
};

export default db;
