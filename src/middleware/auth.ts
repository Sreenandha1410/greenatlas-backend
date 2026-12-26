import jwt from 'jsonwebtoken';
import type { Request, Response, NextFunction } from 'express';

export interface AuthPayload {
  id: string;
  role: string;
  email?: string;
  username?: string;
  name?: string;
  user_id?: string;
}

export interface AuthRequest extends Request {
  user?: AuthPayload;
}

const authMiddleware = (req: AuthRequest, res: Response, next: NextFunction): void => {
  const header = req.headers.authorization;
  const token = header && header.startsWith('Bearer ') ? header.split(' ')[1] : null;

  if (!token) {
    res.status(401).json({ error: 'Unauthorized: No token provided' });
    return;
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET as string, {
      algorithms: ['HS256'],
    }) as AuthPayload;

    if (decoded.role !== 'admin') {
      res.status(403).json({ error: 'Forbidden: Admins only' });
      return;
    }

    req.user = decoded;
    next();
  } catch (err: any) {
    if (err && err.name === 'TokenExpiredError') {
      res.status(401).json({ error: 'Session expired. Please log in again.' });
      return;
    }
    res.status(401).json({ error: 'Unauthorized: Invalid token' });
  }
};

export default authMiddleware;
