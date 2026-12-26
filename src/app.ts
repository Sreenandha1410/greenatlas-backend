import 'dotenv/config';

if (!process.env.JWT_SECRET) {
  console.error('FATAL: JWT_SECRET is not defined in environment variables.');
  process.exit(1);
}

import express, { Request, Response, NextFunction } from 'express';
import cors, { CorsOptions } from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { connectDB, mongoose } from './config/db';

import treesRouter from './routes/trees';
import speciesRouter from './routes/species';
import areasRouter from './routes/areas';
import authRouter from './routes/auth';
import complaintsRouter from './routes/complaints';
import boardsRouter from './routes/boards';

const app = express();

app.disable('x-powered-by');
app.set('trust proxy', 1);

app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' },
}));

const allowedOrigins = [
  'https://sonagreenatlas.in',
  'https://www.sonagreenatlas.in',
  'https://sona-greenatlas.vercel.app',
  'http://localhost:5173',
];

const corsOptions: CorsOptions = {
  origin: (origin, callback) => {
    const frontendUrl = process.env.FRONTEND_URL;
    if (
      !origin ||
      allowedOrigins.includes(origin) ||
      (frontendUrl && origin === frontendUrl)
    ) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  methods: ['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  credentials: true,
};

app.use(cors(corsOptions));
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));

app.get('/health', (_req: Request, res: Response) => {
  const dbType = process.env.DB_TYPE || 'pg';
  const dbConnected =
    dbType === 'mongodb'
      ? Boolean(mongoose && mongoose.connection && mongoose.connection.readyState === 1)
      : true;

  res.status(200).json({
    status: 'OK',
    message: 'Green Atlas backend is running',
    database: {
      type: dbType,
      connected: dbConnected,
      name: dbType === 'mongodb' ? mongoose?.connection?.name || null : null,
    },
    environment: process.env.NODE_ENV || 'development',
    uptime_seconds: Math.round(process.uptime()),
  });
});

const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests from this IP, please try again later.' },
});
app.use('/api', globalLimiter);

app.use('/api/trees', treesRouter);
app.use('/api/species', speciesRouter);
app.use('/api/areas', areasRouter);
app.use('/api/auth', authRouter);
app.use('/api/complaints', complaintsRouter);
app.use('/api/boards', boardsRouter);

app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
  if (err && err.message === 'Not allowed by CORS') {
    res.status(403).json({ error: 'CORS origin denied' });
    return;
  }
  if (err && err.code === 'LIMIT_FILE_SIZE') {
    res.status(413).json({ error: 'File too large (max 5 MB)' });
    return;
  }
  console.error('Unhandled error:', err);
  res.status(500).json({ error: 'Internal server error' });
});

const PORT = Number(process.env.PORT) || 5000;

connectDB()
  .then(() => {
    app.listen(PORT, '0.0.0.0', () => {
      console.log(`Server running on port ${PORT}`);
    });
  })
  .catch((err) => {
    console.error('DB connection failed:', err);
    process.exit(1);
  });

const shutdown = async (signal: string) => {
  console.log(`${signal} received, closing DB connection...`);
  if (mongoose && mongoose.connection) {
    await mongoose.connection.close().catch(() => {});
  }
  process.exit(0);
};

process.on('SIGINT', () => { void shutdown('SIGINT'); });
process.on('SIGTERM', () => { void shutdown('SIGTERM'); });
