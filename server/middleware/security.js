const allBuckets = new Set();

// Drop expired buckets so the map cannot grow without bound.
setInterval(() => {
  const now = Date.now();
  for (const buckets of allBuckets) for (const [key, value] of buckets) if (now - value.start > 60 * 60 * 1000) buckets.delete(key);
}, 10 * 60 * 1000).unref();

export function rateLimit({ windowMs = 15 * 60 * 1000, max = 100, keyGenerator = (req) => req.ip } = {}) {
  const buckets = new Map(); // each limiter has its own store
  allBuckets.add(buckets);
  return (req, res, next) => {
    const key = keyGenerator(req);
    const now = Date.now();
    const current = buckets.get(key);
    if (!current || now - current.start >= windowMs) {
      buckets.set(key, { start: now, count: 1 });
      return next();
    }
    current.count += 1;
    if (current.count > max) {
      res.set('Retry-After', String(Math.ceil((windowMs - (now - current.start)) / 1000)));
      return res.status(429).json({ error: 'Too many requests. Please try again later.' });
    }
    next();
  };
}

export const loginRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  keyGenerator: (req) => `${req.ip}:${String(req.body?.email || '').toLowerCase().trim()}`,
});

// Counted per signed-in user (not per IP) so a whole classroom behind one school router is not throttled together.
export const apiRateLimit = rateLimit({
  windowMs: 60 * 1000,
  max: 300,
  keyGenerator: (req) => {
    const auth = String(req.headers.authorization || '');
    return auth.length > 40 ? `u:${auth.slice(-32)}` : `ip:${req.ip}`;
  },
});

export const registerRateLimit = rateLimit({ windowMs: 60 * 60 * 1000, max: 30 });
export const publicFormRateLimit = rateLimit({ windowMs: 10 * 60 * 1000, max: 20 });
