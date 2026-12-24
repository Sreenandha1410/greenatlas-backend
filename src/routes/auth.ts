import { Router, Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { userRepo } from '../repositories';
import authMiddleware, { AuthRequest } from '../middleware/auth';
import { limiters } from '../middleware/common';

const router = Router();

// POST /api/auth/login
router.post('/login', limiters.login, async (req: Request, res: Response) => {
  const { username, password } = req.body || {};
  if (
    typeof username !== 'string' ||
    typeof password !== 'string' ||
    !username.trim() ||
    !password
  ) {
    res.status(400).json({ error: 'Username and password required' });
    return;
  }

  try {
    const user = await userRepo.findByUsername(username.trim());
    if (!user) {
      res.status(401).json({ error: 'Invalid credentials' });
      return;
    }

    const match = await bcrypt.compare(password, user.password_hash);
    if (!match) {
      res.status(401).json({ error: 'Invalid credentials' });
      return;
    }

    const token = jwt.sign(
      { id: user.id || String(user._id), role: user.role },
      process.env.JWT_SECRET as string,
      { expiresIn: '7d' }
    );
    res.json({ token, role: user.role });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Authentication failed' });
  }
});

// PUT /api/auth/change-password
router.put('/change-password', authMiddleware, limiters.password, async (req: AuthRequest, res: Response) => {
  const { currentPassword, newPassword } = req.body || {};
  if (
    typeof currentPassword !== 'string' ||
    typeof newPassword !== 'string' ||
    !currentPassword ||
    newPassword.length < 6
  ) {
    res.status(400).json({ error: 'Password must be at least 6 characters' });
    return;
  }

  try {
    const user = await userRepo.findById(req.user!.id);
    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    const match = await bcrypt.compare(currentPassword, user.password_hash);
    if (!match) {
      res.status(401).json({ error: 'Current password incorrect' });
      return;
    }

    const hash = await bcrypt.hash(newPassword, 10);
    await userRepo.updatePassword(user.id || String(user._id), hash);

    res.json({ success: true });
  } catch (err) {
    console.error('Change password error:', err);
    res.status(500).json({ error: 'Failed to update password' });
  }
});

export = router;
