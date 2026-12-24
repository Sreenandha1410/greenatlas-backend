import rateLimit from 'express-rate-limit';

const makeLimiter = (windowMs: number, max: number, message: string) =>
  rateLimit({
    windowMs,
    max,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: message },
  });

export const limiters = {
  login: makeLimiter(15 * 60 * 1000, 5, 'Too many login attempts. Please try again after 15 minutes.'),
  password: makeLimiter(15 * 60 * 1000, 10, 'Too many password change attempts. Please try again later.'),
  complaint: makeLimiter(10 * 60 * 1000, 5, 'Too many reports submitted. Please wait a few minutes.'),
  upload: makeLimiter(10 * 60 * 1000, 10, 'Too many uploads. Please wait a few minutes.'),
  views: makeLimiter(60 * 1000, 30, 'Too many view events.'),
  export: makeLimiter(15 * 60 * 1000, 10, 'Too many export requests. Please try again later.'),
};

export const escapeCsvValue = (v: unknown): string => {
  if (v === null || v === undefined) return '';
  let s = Array.isArray(v) ? v.join('; ') : String(v);
  if (/^[=+\-@\t\r]/.test(s)) {
    s = `'${s}`;
  }
  return s;
};

export const sanitizeCsvRow = (row: Record<string, unknown>): Record<string, unknown> => {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(row)) {
    out[k] = typeof v === 'string' || Array.isArray(v) ? escapeCsvValue(v) : v;
  }
  return out;
};
