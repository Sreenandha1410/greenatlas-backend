import { Router, Request, Response } from 'express';
import { areaRepo } from '../repositories';
import authMiddleware from '../middleware/auth';

const router = Router();

// GET /api/areas
router.get('/', async (_req: Request, res: Response) => {
  try {
    res.json(await areaRepo.getAll());
  } catch (err) {
    console.error('Failed to get areas:', err);
    res.status(500).json({ error: 'Failed to retrieve areas' });
  }
});

// GET /api/areas/:area/info
router.get('/:area/info', async (req: Request, res: Response) => {
  try {
    const area = await areaRepo.getByArea(req.params.area);
    if (!area) {
      res.status(404).json({ error: 'Area not found' });
      return;
    }
    res.json({
      area: area.area,
      area_code: area.area_code,
      image_url: area.image_url || '',
      description: area.description || '',
      navigation_notes: area.navigation_notes || '',
    });
  } catch (err) {
    console.error('Failed to get area info:', err);
    res.status(500).json({ error: 'Failed to retrieve area info' });
  }
});

// POST /api/areas
router.post('/', authMiddleware, async (req: Request, res: Response) => {
  try {
    const { area, area_code, image_url, description, navigation_notes } = req.body || {};
    if (
      typeof area !== 'string' || !area.trim() ||
      typeof area_code !== 'string' || !area_code.trim()
    ) {
      res.status(400).json({ error: 'Area name and area code are required' });
      return;
    }

    const existing = await areaRepo.getByArea(area.trim());
    if (existing) {
      res.status(409).json({ error: 'An area with this name already exists' });
      return;
    }

    const created = await areaRepo.create({
      area: area.trim(),
      area_code: area_code.trim().toUpperCase(),
      image_url,
      description,
      navigation_notes,
    });

    res.status(201).json(created);
  } catch (err: any) {
    if (err && err.code === 11000) {
      res.status(409).json({ error: 'An area with this name already exists' });
      return;
    }
    console.error('Failed to create area:', err);
    res.status(500).json({ error: 'Failed to create area' });
  }
});

// DELETE /api/areas/:area
router.delete('/:area', authMiddleware, async (req: Request, res: Response) => {
  try {
    const deleted = await areaRepo.remove(req.params.area);
    if (!deleted) {
      res.status(404).json({ error: 'Area not found' });
      return;
    }
    res.json({ message: 'Area deleted successfully' });
  } catch (err) {
    console.error('Failed to delete area:', err);
    res.status(500).json({ error: 'Failed to delete area' });
  }
});

// PUT /api/areas/:area/info
router.put('/:area/info', authMiddleware, async (req: Request, res: Response) => {
  try {
    const { image_url, description, navigation_notes } = req.body || {};
    const updated = await areaRepo.updateInfo(req.params.area, {
      image_url,
      description,
      navigation_notes,
    });

    if (!updated) {
      res.status(404).json({ error: 'Area not found' });
      return;
    }

    res.json(updated);
  } catch (err) {
    console.error('Failed to update area info:', err);
    res.status(500).json({ error: 'Failed to update area info' });
  }
});

export = router;
