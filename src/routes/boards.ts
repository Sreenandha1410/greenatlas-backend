import { Router, Request, Response } from 'express';
import { boardRepo } from '../repositories';
import authMiddleware from '../middleware/auth';
import { limiters, escapeCsvValue } from '../middleware/common';

const router = Router();

// GET /api/boards
router.get('/', async (req: Request, res: Response) => {
  try {
    const { status, type, area, search, flora_type } = req.query;
    const boards = await boardRepo.getAll({ status, type, area, search, flora_type });
    res.json(boards);
  } catch (err) {
    console.error('GET /boards:', err);
    res.status(500).json({ error: 'Failed to fetch boards' });
  }
});

// GET /api/boards/stats
router.get('/stats', async (_req: Request, res: Response) => {
  try {
    const stats = await boardRepo.getStats();
    res.json(stats);
  } catch (err) {
    console.error('GET /boards/stats:', err);
    res.status(500).json({ error: 'Failed to fetch board stats' });
  }
});

// GET /api/boards/missing
router.get('/missing', authMiddleware, async (_req: Request, res: Response) => {
  try {
    const trees = await boardRepo.getMissingTrees();
    res.json(trees);
  } catch (err) {
    console.error('GET /boards/missing:', err);
    res.status(500).json({ error: 'Failed to fetch missing boards data' });
  }
});

// POST /api/boards/bulk
router.post('/bulk', authMiddleware, limiters.export, async (req: Request, res: Response) => {
  try {
    const { treeIds } = req.body || {};
    if (!Array.isArray(treeIds) || !treeIds.length) {
      res.status(400).json({ error: 'treeIds array is required' });
      return;
    }
    const cleanIds = treeIds.map((id) => String(id).trim()).filter(Boolean);
    const result = await boardRepo.bulkCreate(cleanIds);
    res.json(result);
  } catch (err) {
    console.error('POST /boards/bulk:', err);
    res.status(500).json({ error: 'Failed to bulk create boards' });
  }
});

// GET /api/boards/export/csv
router.get('/export/csv', authMiddleware, limiters.export, async (_req: Request, res: Response) => {
  try {
    const boards = await boardRepo.getAll({});
    const headers = [
      'board_id', 'primary_tree_id', 'common_name', 'botanical_name',
      'board_type', 'group_count', 'status', 'area',
      'location_description', 'installed_date', 'last_checked',
      'installed_by', 'notes', 'created_at',
    ];
    const csvCell = (v: unknown): string => {
      const s = escapeCsvValue(v);
      return s.includes(',') || s.includes('"') || s.includes('\n')
        ? `"${s.replace(/"/g, '""')}"`
        : s;
    };
    const csv = [headers.join(',')]
      .concat(boards.map((b: any) => headers.map((h) => csvCell(b[h])).join(',')))
      .join('\n');
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="green_atlas_boards.csv"');
    res.send(csv);
  } catch (err) {
    console.error('GET /boards/export/csv:', err);
    res.status(500).json({ error: 'Failed to export boards' });
  }
});

// GET /api/boards/:id
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const board = await boardRepo.getById(req.params.id);
    if (!board) {
      res.status(404).json({ error: 'Board not found' });
      return;
    }
    res.json(board);
  } catch (err) {
    console.error('GET /boards/:id:', err);
    res.status(500).json({ error: 'Failed to fetch board' });
  }
});

// POST /api/boards
router.post('/', authMiddleware, async (req: Request, res: Response) => {
  try {
    const { primary_tree_id, board_type = 'individual' } = req.body || {};
    if (typeof primary_tree_id !== 'string' || !primary_tree_id.trim()) {
      res.status(400).json({ error: 'primary_tree_id is required' });
      return;
    }
    if (!['individual', 'group'].includes(board_type)) {
      res.status(400).json({ error: 'Invalid board_type' });
      return;
    }
    const board = await boardRepo.create(req.body);
    res.status(201).json(board);
  } catch (err: any) {
    if (err && (err.code === '23505' || err.code === 'ER_DUP_ENTRY' || err.code === 11000)) {
      res.status(409).json({ error: 'A board already exists for this tree ID' });
      return;
    }
    console.error('POST /boards:', err);
    res.status(500).json({ error: 'Failed to create board' });
  }
});

// PUT /api/boards/:id
router.put('/:id', authMiddleware, async (req: Request, res: Response) => {
  try {
    const board = await boardRepo.update(req.params.id, req.body);
    if (!board) {
      res.status(404).json({ error: 'Board not found' });
      return;
    }
    res.json(board);
  } catch (err) {
    console.error('PUT /boards/:id:', err);
    res.status(500).json({ error: 'Failed to update board' });
  }
});

// PATCH /api/boards/:id/status
router.patch('/:id/status', authMiddleware, async (req: Request, res: Response) => {
  try {
    const { status } = req.body || {};
    const valid = ['Need to Fix', 'Board Fixed', 'Requires Maintenance'];
    if (!valid.includes(status)) {
      res.status(400).json({ error: 'Invalid status value' });
      return;
    }
    const board = await boardRepo.updateStatus(req.params.id, status);
    if (!board) {
      res.status(404).json({ error: 'Board not found' });
      return;
    }
    res.json(board);
  } catch (err) {
    console.error('PATCH /boards/:id/status:', err);
    res.status(500).json({ error: 'Failed to update status' });
  }
});

// PATCH /api/boards/:id/dates
router.patch('/:id/dates', authMiddleware, async (req: Request, res: Response) => {
  try {
    const { installed_date, last_checked } = req.body || {};
    const board = await boardRepo.updateDates(req.params.id, { installed_date, last_checked });
    if (!board) {
      res.status(404).json({ error: 'Board not found' });
      return;
    }
    res.json(board);
  } catch (err) {
    console.error('PATCH /boards/:id/dates:', err);
    res.status(500).json({ error: 'Failed to update dates' });
  }
});

// DELETE /api/boards/:id
router.delete('/:id', authMiddleware, async (req: Request, res: Response) => {
  try {
    await boardRepo.remove(req.params.id);
    res.json({ message: 'Board deleted' });
  } catch (err) {
    console.error('DELETE /boards/:id:', err);
    res.status(500).json({ error: 'Failed to delete board' });
  }
});

export = router;
