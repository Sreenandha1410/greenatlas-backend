const router = require('express').Router();
const rateLimit = require('express-rate-limit');

const authMiddleware = require('../middleware/auth');
const { cloudinary, upload } = require('../config/cloudinary');
const { getPool } = require('../config/db');
const { complaintRepo } = require('../repositories');

const complaintLimiter = rateLimit({
  windowMs: 10 * 60 * 1000, // 10 minutes
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many reports submitted. Please wait a few minutes.' },
});

const uploadLimiter = rateLimit({
  windowMs: 10 * 60 * 1000, // 10 minutes
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many uploads. Please wait a few minutes.' },
});

// POST /api/complaints/upload
router.post('/upload', uploadLimiter, upload.single('image'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No image provided' });
    }

    const result = await new Promise((resolve, reject) => {
      cloudinary.uploader.upload_stream(
        { folder: 'green-atlas/complaints' },
        (error, result) => {
          if (error) reject(error);
          else resolve(result);
        }
      ).end(req.file.buffer);
    });

    res.json({ url: result.secure_url });
  } catch (err) {
    console.error('Complaint image upload error:', err);
    res.status(500).json({ error: 'Image upload failed' });
  }
});

// POST /api/complaints
router.post('/', complaintLimiter, async (req, res) => {
  try {
    const {
      student_name,
      department,
      tree_id,
      tree_name,
      tree_area,
      issue_type,
      description,
      image_url,
    } = req.body || {};

    if (
      typeof student_name !== 'string' || !student_name.trim() ||
      typeof department !== 'string' || !department.trim() ||
      typeof tree_id !== 'string' || !tree_id.trim() ||
      typeof issue_type !== 'string' || !issue_type.trim()
    ) {
      return res.status(400).json({ error: 'Please fill all required fields' });
    }

    const clean = {
      student_name: student_name.trim().slice(0, 150),
      department: department.trim().slice(0, 150),
      tree_id: tree_id.trim().slice(0, 100),
      tree_name: typeof tree_name === 'string' ? tree_name.trim().slice(0, 150) || null : null,
      tree_area: typeof tree_area === 'string' ? tree_area.trim().slice(0, 150) || null : null,
      issue_type: issue_type.trim().slice(0, 100),
      description: typeof description === 'string' ? description.trim().slice(0, 1000) || null : null,
      image_url: typeof image_url === 'string' ? image_url.trim().slice(0, 500) || null : null,
    };

    if (process.env.DB_TYPE === 'mongodb') {
      const created = await complaintRepo.create(clean);
      return res.status(201).json(created);
    }

    const pool = getPool();
    const isPg = process.env.DB_TYPE !== 'mysql';

    if (isPg) {
      const { rows } = await pool.query(
        `INSERT INTO complaints
        (student_name, department, tree_id, tree_name, tree_area, issue_type, description, image_url, status)
        VALUES ($1,$2,$3,$4,$5,$6,$7,$8,'Pending') RETURNING *`,
        [clean.student_name, clean.department, clean.tree_id, clean.tree_name, clean.tree_area, clean.issue_type, clean.description, clean.image_url]
      );
      return res.status(201).json(rows[0]);
    } else {
      const [insertRes] = await pool.query(
        `INSERT INTO complaints
        (student_name, department, tree_id, tree_name, tree_area, issue_type, description, image_url, status)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'Pending')`,
        [clean.student_name, clean.department, clean.tree_id, clean.tree_name, clean.tree_area, clean.issue_type, clean.description, clean.image_url]
      );
      const [rows] = await pool.query('SELECT * FROM complaints WHERE id = ? LIMIT 1', [insertRes.insertId]);
      return res.status(201).json(rows[0]);
    }
  } catch (err) {
    console.error('Complaint submit error:', err);
    res.status(500).json({ error: 'Failed to submit complaint' });
  }
});

// GET /api/complaints
router.get('/', authMiddleware, async (req, res) => {
  try {
    if (process.env.DB_TYPE === 'mongodb') {
      return res.json(await complaintRepo.getAll());
    }

    const pool = getPool();
    const isPg = process.env.DB_TYPE !== 'mysql';
    const result = await pool.query('SELECT * FROM complaints ORDER BY created_at DESC');
    const rows = isPg ? result.rows : result[0];
    res.json(rows);
  } catch (err) {
    console.error('Get complaints error:', err);
    res.status(500).json({ error: 'Failed to fetch complaints' });
  }
});

// PUT /api/complaints/:id/status
router.put('/:id/status', authMiddleware, async (req, res) => {
  try {
    const { status, admin_notes } = req.body || {};
    const allowedStatuses = ['Pending', 'In Progress', 'Resolved'];

    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({ error: 'Invalid status' });
    }

    const cleanNotes = typeof admin_notes === 'string' ? admin_notes.trim().slice(0, 1000) || null : null;

    if (process.env.DB_TYPE === 'mongodb') {
      const updated = await complaintRepo.updateStatus(req.params.id, { status, admin_notes: cleanNotes });
      if (!updated) return res.status(404).json({ error: 'Complaint not found' });
      return res.json(updated);
    }

    const pool = getPool();
    const isPg = process.env.DB_TYPE !== 'mysql';

    if (isPg) {
      const { rows } = await pool.query(
        `UPDATE complaints SET status = $1, admin_notes = $2, updated_at = CURRENT_TIMESTAMP
         WHERE id = $3 RETURNING *`,
        [status, cleanNotes, req.params.id]
      );
      if (rows.length === 0) return res.status(404).json({ error: 'Complaint not found' });
      return res.json(rows[0]);
    } else {
      await pool.query(
        `UPDATE complaints SET status = ?, admin_notes = ?, updated_at = CURRENT_TIMESTAMP
         WHERE id = ?`,
        [status, cleanNotes, req.params.id]
      );
      const [rows] = await pool.query('SELECT * FROM complaints WHERE id = ? LIMIT 1', [req.params.id]);
      if (rows.length === 0) return res.status(404).json({ error: 'Complaint not found' });
      return res.json(rows[0]);
    }
  } catch (err) {
    console.error('Update complaint error:', err);
    res.status(500).json({ error: 'Failed to update complaint' });
  }
});

module.exports = router;
