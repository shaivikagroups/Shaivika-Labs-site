// Small in-memory rate limit. It counts requests per IP inside a time window.
// It is enough for one API process. With several processes each one counts alone.

const buckets = new Map();

function sweep(now) {
  for (const [key, entry] of buckets) {
    if (entry.reset <= now) buckets.delete(key);
  }
}

export function rateLimit({ name, windowMs, max, message }) {
  const prefix = name || 'default';
  return (req, res, next) => {
    const now = Date.now();
    const key = `${prefix}:${req.ip || 'unknown'}`;
    let entry = buckets.get(key);
    if (!entry || entry.reset <= now) {
      entry = { count: 0, reset: now + windowMs };
      buckets.set(key, entry);
    }
    entry.count += 1;
    if (buckets.size > 10000) sweep(now);

    if (entry.count > max) {
      const seconds = Math.ceil((entry.reset - now) / 1000);
      res.set('Retry-After', String(seconds));
      return res.status(429).json({
        error: message || 'Too many requests. Please wait and try again.',
      });
    }
    next();
  };
}
