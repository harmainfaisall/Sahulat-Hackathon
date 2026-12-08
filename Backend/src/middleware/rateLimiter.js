function createRateLimiter({
  windowMs = 15 * 60 * 1000,
  max = 100,
  message = 'Too many requests. Please wait a moment before trying again.',
  keyGenerator = (req) => `${req.ip}:${req.baseUrl}`,
} = {}) {
  const buckets = new Map();

  // Periodically prune expired rate-limit windows so memory stays bounded
  const cleanupInterval = setInterval(() => {
    const now = Date.now();
    for (const [key, entry] of buckets.entries()) {
      if (entry.resetAt <= now) {
        buckets.delete(key);
      }
    }
  }, Math.min(windowMs, 5 * 60 * 1000));

  if (typeof cleanupInterval.unref === 'function') {
    cleanupInterval.unref();
  }

  return function rateLimitMiddleware(req, res, next) {
    const now = Date.now();
    const key = keyGenerator(req);
    let record = buckets.get(key);

    if (!record || record.resetAt <= now) {
      record = { count: 0, resetAt: now + windowMs };
      buckets.set(key, record);
    }

    record.count += 1;

    const remaining = Math.max(0, max - record.count);
    res.setHeader('X-RateLimit-Limit', String(max));
    res.setHeader('X-RateLimit-Remaining', String(remaining));
    res.setHeader('X-RateLimit-Reset', String(Math.ceil(record.resetAt / 1000)));

    if (record.count > max) {
      return res.status(429).json({
        message,
        code: 'RATE_LIMIT_EXCEEDED',
      });
    }

    return next();
  };
}

module.exports = {
  createRateLimiter,
};
