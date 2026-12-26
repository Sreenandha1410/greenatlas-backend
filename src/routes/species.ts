import { Router, Request, Response } from 'express';
import { speciesRepo } from '../repositories';
import authMiddleware from '../middleware/auth';

const router = Router();

router.get('/', async (_req: Request, res: Response) => {
  try {
    res.json(await speciesRepo.getAll());
  } catch (err) {
    console.error('Failed to get species:', err);
    res.status(500).json({ error: 'Failed to retrieve species' });
  }
});

router.get('/:id', async (req: Request, res: Response) => {
  try {
    const s = await speciesRepo.getById(req.params.id);
    if (!s) {
      res.status(404).json({ error: 'Species not found' });
      return;
    }
    res.json(s);
  } catch (err) {
    console.error('Failed to get species by ID:', err);
    res.status(500).json({ error: 'Failed to retrieve species' });
  }
});

router.post('/', authMiddleware, async (req: Request, res: Response) => {
  try {
    const s = await speciesRepo.create(req.body);
    res.status(201).json(s);
  } catch (err: any) {
    if (err && err.code === 11000) {
      res.status(409).json({ error: 'Species ID already exists' });
      return;
    }
    console.error('Failed to create species:', err);
    res.status(500).json({ error: 'Failed to create species' });
  }
});

router.put('/:id', authMiddleware, async (req: Request, res: Response) => {
  try {
    const s = await speciesRepo.update(req.params.id, req.body);
    if (!s) {
      res.status(404).json({ error: 'Species not found' });
      return;
    }
    res.json(s);
  } catch (err) {
    console.error('Species update error:', err);
    res.status(500).json({ error: 'Failed to update species' });
  }
});

router.delete('/:id', authMiddleware, async (req: Request, res: Response) => {
  try {
    await speciesRepo.remove(req.params.id);
    res.json({ success: true });
  } catch (err) {
    console.error('Failed to delete species:', err);
    res.status(500).json({ error: 'Failed to delete species' });
  }
});

export = router;
