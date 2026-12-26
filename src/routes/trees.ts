import { Router, Request, Response } from 'express';
import QRCode from 'qrcode';
import { Parser } from 'json2csv';
import PDFDocument from 'pdfkit';
import {
  treeRepo,
  imageRepo,
  locationHistoryRepo,
  exportRepo,
} from '../repositories';
import authMiddleware, { AuthRequest } from '../middleware/auth';
import { limiters, sanitizeCsvRow } from '../middleware/common';
import { cloudinary, upload } from '../config/cloudinary';
import { getPool } from '../config/db';

const router = Router();

// GET /api/trees
router.get('/', async (req: Request, res: Response) => {
  try {
    const trees = await treeRepo.getAll(req.query);
    res.json(trees);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/trees/stats
router.get('/stats', async (_req: Request, res: Response) => {
  try {
    res.json(await treeRepo.getStats());
  } catch (err) {
    console.error('Stats error:', err);
    res.status(500).json({ error: 'Failed to get stats' });
  }
});

// GET /api/trees/stats/detailed
router.get('/stats/detailed', async (_req: Request, res: Response) => {
  try {
    res.json(await treeRepo.getDetailedStats());
  } catch (err) {
    console.error('Detailed stats error:', err);
    res.status(500).json({ error: 'Failed to get detailed stats' });
  }
});

// GET /api/trees/export/csv
router.get('/export/csv', authMiddleware, limiters.export, async (req: Request, res: Response) => {
  try {
    const trees = await treeRepo.getAll(req.query);
    const fields = ['tree_id', 'common_name', 'botanical_name', 'family', 'area', 'latitude', 'longitude', 'age', 'conservation_status'];
    const parser = new Parser({ fields });
    const csv = parser.parse(trees.map(sanitizeCsvRow));
    res.header('Content-Type', 'text/csv');
    res.attachment('campus_trees.csv');
    res.send(csv);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/trees/export/pdf
router.get('/export/pdf', authMiddleware, limiters.export, async (req: Request, res: Response) => {
  try {
    const trees = await treeRepo.getAll(req.query);
    const doc = new PDFDocument({ margin: 40, size: 'A4' });
    res.header('Content-Type', 'application/pdf');
    res.attachment('campus_trees.pdf');
    doc.pipe(res);

    doc.fontSize(18).fillColor('#2d5a27').text('Campus Tree Map — Tree List', { align: 'center' });
    doc.moveDown();
    doc.fontSize(10).fillColor('#888').text(`Total: ${trees.length} trees`, { align: 'center' });
    doc.moveDown();

    trees.forEach((t: any, i: number) => {
      if (doc.y > 720) doc.addPage();
      doc.fontSize(11).fillColor('#1a1a1a').text(`${i + 1}. ${t.common_name}`, { continued: true })
        .fillColor('#666').text(`  (${t.botanical_name})`);
      doc.fontSize(9).fillColor('#888')
        .text(`   Area: ${t.area}  |  Family: ${t.family}  |  ID: ${t.tree_id}`);
      doc.moveDown(0.3);
    });

    doc.end();
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/trees/export/table/:table
router.get('/export/table/:table', authMiddleware, limiters.export, async (req: Request, res: Response) => {
  try {
    const tableName = String(req.params.table || '').toLowerCase().trim();
    const format = String(req.query.format || 'csv').toLowerCase().trim();

    const ALLOWED_TABLES = [
      'trees', 'species', 'areas', 'complaints', 'tree_images',
      'tree_location_history', 'page_views', 'users', 'tree_boards',
    ];

    if (!ALLOWED_TABLES.includes(tableName)) {
      res.status(400).json({
        error: `Invalid table name. Allowed tables: ${ALLOWED_TABLES.join(', ')}`,
      });
      return;
    }

    let rows: Record<string, any>[] = [];
    if (process.env.DB_TYPE === 'mongodb') {
      rows = await exportRepo.exportTableRows(tableName);
    } else {
      const pool = getPool();
      const isPg = process.env.DB_TYPE !== 'mysql';
      const query = `SELECT * FROM ${tableName}`;

      if (isPg) {
        const result = await pool.query(query);
        rows = result.rows || [];
      } else {
        const [resultRows] = await pool.query(query);
        rows = Array.isArray(resultRows) ? resultRows : [];
      }
    }

    if (tableName === 'users') {
      rows = rows.map((u) => {
        const copy = { ...u };
        delete copy.password_hash;
        delete copy.password;
        return copy;
      });
    }

    const timestamp = new Date().toISOString().slice(0, 10);
    const filename = `green_atlas_${tableName}_${timestamp}`;

    if (format === 'json') {
      res.setHeader('Content-Type', 'application/json');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}.json"`);
      res.send(JSON.stringify(rows, null, 2));
      return;
    }

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}.csv"`);

    if (!rows || rows.length === 0) {
      res.send('');
      return;
    }

    const fields = Object.keys(rows[0]);
    const parser = new Parser({ fields, defaultValue: '' });
    const csv = parser.parse(rows.map(sanitizeCsvRow));
    res.send(csv);
  } catch (err) {
    console.error('Table export error:', err);
    res.status(500).json({ error: 'Failed to export table data' });
  }
});

// GET /api/trees/gallery
router.get('/gallery', async (_req: Request, res: Response) => {
  try {
    res.json(await treeRepo.getGallery());
  } catch (err) {
    console.error('Gallery error:', err);
    res.status(500).json({ error: 'Failed to get gallery' });
  }
});

// GET /api/trees/views
router.get('/views', async (_req: Request, res: Response) => {
  try {
    res.json({ count: await treeRepo.getViewCount() });
  } catch (err) {
    console.error('Get views error:', err);
    res.status(500).json({ error: 'Failed to get views' });
  }
});

// POST /api/trees/views
router.post('/views', limiters.views, async (req: Request, res: Response) => {
  try {
    const count = await treeRepo.recordView(req.body);
    res.json({ count });
  } catch (err) {
    console.error('Record view error:', err);
    res.status(500).json({ error: 'Failed to record view' });
  }
});

// GET /api/trees/:id/nearby
router.get('/:id/nearby', async (req: Request, res: Response) => {
  try {
    const radius = parseInt(String(req.query.radius || ''), 10) || 100;
    const trees = await treeRepo.getNearby(req.params.id, radius);
    res.json(trees);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/trees/:id/qr
router.get('/:id/qr', async (req: Request, res: Response) => {
  try {
    const treeId = String(req.params.id || '').trim();
    if (!treeId || treeId.length > 100) {
      res.status(400).json({ error: 'Invalid tree ID' });
      return;
    }
    const base = (process.env.FRONTEND_URL || '').replace(/\/+$/, '');
    const url = `${base}/trees/${encodeURIComponent(treeId)}`;
    const qr = await QRCode.toDataURL(url, { width: 300, margin: 2 });
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.json({ qr, url });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('/:id/images', async (req: Request, res: Response) => {
  try {
    if (process.env.DB_TYPE === 'mongodb') {
      res.json(await imageRepo.getByTreeId(req.params.id));
      return;
    }

    const pool = getPool();
    const isPg = process.env.DB_TYPE !== 'mysql';
    const query = isPg
      ? 'SELECT * FROM tree_images WHERE tree_id=$1 ORDER BY is_primary DESC, id ASC'
      : 'SELECT * FROM tree_images WHERE tree_id=? ORDER BY is_primary DESC, id ASC';
    const result = await pool.query(query, [req.params.id]);
    res.json(isPg ? result.rows : result[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/:id/images', authMiddleware, async (req: Request, res: Response) => {
  try {
    const { image_url, caption, is_primary } = req.body || {};

    if (process.env.DB_TYPE === 'mongodb') {
      const created = await imageRepo.create(req.params.id, { image_url, caption, is_primary });
      res.status(201).json(created);
      return;
    }

    const pool = getPool();
    const isPg = process.env.DB_TYPE !== 'mysql';

    if (isPg) {
      const { rows } = await pool.query(
        'INSERT INTO tree_images (tree_id, image_url, caption, is_primary) VALUES ($1,$2,$3,$4) RETURNING *',
        [req.params.id, image_url, caption, is_primary || false]
      );
      res.status(201).json(rows[0]);
    } else {
      const [insertRes] = await pool.query(
        'INSERT INTO tree_images (tree_id, image_url, caption, is_primary) VALUES (?, ?, ?, ?)',
        [req.params.id, image_url, caption, is_primary ? 1 : 0]
      );
      const [rows] = await pool.query('SELECT * FROM tree_images WHERE id = ? LIMIT 1', [insertRes.insertId]);
      res.status(201).json(rows[0]);
    }
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.delete('/:id/images/:imgId', authMiddleware, async (req: Request, res: Response) => {
  try {
    if (process.env.DB_TYPE === 'mongodb') {
      await imageRepo.remove(req.params.imgId, req.params.id);
      res.json({ success: true });
      return;
    }

    const pool = getPool();
    const isPg = process.env.DB_TYPE !== 'mysql';
    const query = isPg
      ? 'DELETE FROM tree_images WHERE id=$1 AND tree_id=$2'
      : 'DELETE FROM tree_images WHERE id=? AND tree_id=?';
    await pool.query(query, [req.params.imgId, req.params.id]);
    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/upload', authMiddleware, limiters.upload, upload.single('image'), async (req: Request, res: Response) => {
  try {
    if (!req.file) {
      res.status(400).json({ error: 'No image file uploaded' });
      return;
    }

    const result: any = await new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        { folder: 'campus-trees' },
        (error, result) => {
          if (error) {
            console.error('Cloudinary stream error:', error);
            reject(error);
          } else {
            resolve(result);
          }
        }
      );
      stream.end(req.file!.buffer);
    });

    res.json({ url: result.secure_url });
  } catch (err) {
    console.error('Upload handler error:', err);
    res.status(500).json({ error: 'Image upload failed' });
  }
});

const actorLabel = (req: AuthRequest): string => {
  const u = req.user || ({} as any);
  return String(u.email || u.username || u.name || u.id || u.user_id || 'admin').slice(0, 255);
};

const validLatLng = (lat: unknown, lng: unknown): lat is number =>
  typeof lat === 'number' && typeof lng === 'number' &&
  Number.isFinite(lat) && Number.isFinite(lng) &&
  lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180;

// Recent location history across all trees
router.get('/location-history/recent', authMiddleware, async (req: Request, res: Response) => {
  try {
    const limit = Math.min(Math.max(parseInt(String(req.query.limit || ''), 10) || 20, 1), 100);

    if (process.env.DB_TYPE === 'mongodb') {
      const updates = await locationHistoryRepo.getRecent(limit);
      res.json({ updates });
      return;
    }

    const pool = getPool();
    const isPg = process.env.DB_TYPE !== 'mysql';
    const query = isPg
      ? `SELECT h.*, t.common_name, t.botanical_name, t.area
         FROM tree_location_history h
         LEFT JOIN trees t ON t.tree_id = h.tree_id
         ORDER BY h.created_at DESC, h.id DESC LIMIT $1`
      : `SELECT h.*, t.common_name, t.botanical_name, t.area
         FROM tree_location_history h
         LEFT JOIN trees t ON t.tree_id = h.tree_id
         ORDER BY h.created_at DESC, h.id DESC LIMIT ?`;

    const result = await pool.query(query, [limit]);
    const rows = isPg ? result.rows : result[0];
    res.json({ updates: rows });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Unable to load recent location updates.' });
  }
});

// Export complete location history audit log as CSV
router.get('/location-history/export/csv', authMiddleware, limiters.export, async (_req: Request, res: Response) => {
  try {
    let rows: Record<string, any>[];
    if (process.env.DB_TYPE === 'mongodb') {
      rows = await locationHistoryRepo.getExportRows();
    } else {
      const pool = getPool();
      const isPg = process.env.DB_TYPE !== 'mysql';
      const result = await pool.query(
        `SELECT h.id, h.tree_id, t.common_name, t.area, h.action,
                h.old_latitude, h.old_longitude, h.new_latitude, h.new_longitude,
                h.changed_by, h.reason, h.undo_of_id, h.reversed_by_id, h.created_at
         FROM tree_location_history h LEFT JOIN trees t ON t.tree_id=h.tree_id
         ORDER BY h.created_at DESC, h.id DESC`
      );
      rows = isPg ? result.rows : result[0];
    }

    const fields = [
      'id', 'tree_id', 'common_name', 'area', 'action', 'old_latitude',
      'old_longitude', 'new_latitude', 'new_longitude', 'changed_by', 'reason',
      'undo_of_id', 'reversed_by_id', 'created_at',
    ];
    res.type('text/csv');
    res.attachment('greenatlas-location-history.csv');
    res.send(new Parser({ fields }).parse(rows.map(sanitizeCsvRow)));
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Unable to export location history.' });
  }
});

// History for one tree
router.get('/:id/location-history', authMiddleware, async (req: Request, res: Response) => {
  try {
    const limit = Math.min(Math.max(parseInt(String(req.query.limit || ''), 10) || 50, 1), 100);
    const offset = Math.max(parseInt(String(req.query.offset || ''), 10) || 0, 0);

    if (process.env.DB_TYPE === 'mongodb') {
      const history = await locationHistoryRepo.getByTreeId(req.params.id, limit, offset);
      res.json({ history, limit, offset });
      return;
    }

    const pool = getPool();
    const isPg = process.env.DB_TYPE !== 'mysql';
    const query = isPg
      ? `SELECT * FROM tree_location_history WHERE tree_id=$1
         ORDER BY created_at DESC, id DESC LIMIT $2 OFFSET $3`
      : `SELECT * FROM tree_location_history WHERE tree_id=?
         ORDER BY created_at DESC, id DESC LIMIT ? OFFSET ?`;

    const result = await pool.query(query, [req.params.id, limit, offset]);
    const rows = isPg ? result.rows : result[0];
    res.json({ history: rows, limit, offset });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Unable to load location history.' });
  }
});

// PATCH /:id/location — atomic update + audit insert
router.patch('/:id/location', authMiddleware, async (req: AuthRequest, res: Response) => {
  const { latitude, longitude, reason } = req.body || {};
  if (!validLatLng(latitude, longitude)) {
    res.status(400).json({ error: 'Invalid latitude or longitude.' });
    return;
  }

  if (process.env.DB_TYPE === 'mongodb') {
    try {
      const cleanReason = typeof reason === 'string' ? reason.trim().slice(0, 500) || null : null;
      const result = await locationHistoryRepo.updateTreeLocationAtomic(
        req.params.id,
        latitude,
        longitude,
        actorLabel(req),
        cleanReason
      );
      res.status(result.status).json(result.body);
      return;
    } catch (e) {
      console.error('Location update failed:', e);
      res.status(500).json({ error: 'Failed to update tree location.' });
      return;
    }
  }

  res.status(501).json({ error: 'Non-MongoDB location update not migrated.' });
});

// POST /:id/location/undo
router.post('/:id/location/undo', authMiddleware, async (req: AuthRequest, res: Response) => {
  if (process.env.DB_TYPE === 'mongodb') {
    try {
      const result = await locationHistoryRepo.undoTreeLocationAtomic(
        req.params.id,
        actorLabel(req)
      );
      res.status(result.status).json(result.body);
      return;
    } catch (e) {
      console.error('Location undo failed:', e);
      res.status(500).json({ error: 'Failed to undo tree location.' });
      return;
    }
  }

  res.status(501).json({ error: 'Non-MongoDB location undo not migrated.' });
});

// GET /api/trees/:id
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const tree = await treeRepo.getById(req.params.id);
    if (!tree) {
      res.status(404).json({ error: 'Tree not found' });
      return;
    }
    res.json(tree);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /api/trees
router.post('/', authMiddleware, async (req: Request, res: Response) => {
  try {
    const tree = await treeRepo.create(req.body);
    res.status(201).json(tree);
  } catch (err: any) {
    if (err && err.code === 11000) {
      res.status(409).json({ error: 'Tree ID already exists' });
      return;
    }
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// PUT /api/trees/:id
router.put('/:id', authMiddleware, async (req: Request, res: Response) => {
  try {
    const tree = await treeRepo.update(req.params.id, req.body);
    if (!tree) {
      res.status(404).json({ error: 'Tree not found' });
      return;
    }
    res.json(tree);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// DELETE /api/trees/:id
router.delete('/:id', authMiddleware, async (req: Request, res: Response) => {
  try {
    await treeRepo.remove(req.params.id);
    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export = router;
