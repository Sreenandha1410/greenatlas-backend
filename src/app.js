require('dotenv').config();

if (!process.env.JWT_SECRET) {
  console.error('FATAL: JWT_SECRET is not defined in environment variables.');
  process.exit(1);
}

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const { connectDB } = require('./config/db');

const app = express();

// Disable Express fingerprint header
app.disable('x-powered-by');

// Behind reverse proxy (Nginx / Cloudflare) to extract the real client IP
app.set('trust proxy', 1);

// Security HTTP headers
app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' },
}));

const allowedOrigins = [
  'https://sonagreenatlas.in',
  'https://www.sonagreenatlas.in',
  'https://sona-greenatlas.vercel.app',
  'http://localhost:5173',
];

const corsOptions = {
  origin: function (origin, callback) {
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

// Health check (exempt from rate limiting for uptime monitors)
app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'OK',
    message: 'Green Atlas backend is running',
  });
});

// Global API rate limit: 300 requests per 15 minutes per IP
const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests from this IP, please try again later.' },
});
app.use('/api', globalLimiter);

// Routes
app.use('/api/trees', require('./routes/trees'));
app.use('/api/species', require('./routes/species'));
app.use('/api/areas', require('./routes/areas'));
app.use('/api/auth', require('./routes/auth'));
app.use('/api/complaints', require('./routes/complaints'));
app.use('/api/boards', require('./routes/boards'));

// Centralized error handler
app.use((err, req, res, next) => {
  if (err && err.message === 'Not allowed by CORS') {
    return res.status(403).json({ error: 'CORS origin denied' });
  }
  if (err && err.code === 'LIMIT_FILE_SIZE') {
    return res.status(413).json({ error: 'File too large (max 5 MB)' });
  }
  console.error('Unhandled error:', err);
  res.status(500).json({ error: 'Internal server error' });
});

const PORT = process.env.PORT || 5000;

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

const { mongoose } = require('./config/db'); // only defined when DB_TYPE === 'mongodb'

const shutdown = async (signal) => {
  console.log(`${signal} received, closing DB connection...`);
  if (mongoose && mongoose.connection) {
    await mongoose.connection.close().catch(() => {});
  }
  process.exit(0);
};

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
