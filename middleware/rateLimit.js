const attempts = new Map();

// Basic in-memory rate limiter for demo.
// For production, use Redis or a dedicated store so it works across instances.
function loginRateLimiter(req, res, next) {
  const ip = req.ip;
  const now = Date.now();
  const windowMs = 15 * 60 * 1000;
  const maxAttempts = 5;

  const record = attempts.get(ip) || {
    count: 0,
    firstAttempt: now
  };

  if (now - record.firstAttempt > windowMs) {
    record.count = 0;
    record.firstAttempt = now;
  }

  record.count += 1;
  attempts.set(ip, record);

  if (record.count > maxAttempts) {
    return res.status(429).json({
      error: 'Too many login attempts. Please wait a few minutes and try again.'
    });
  }

  next();
}

module.exports = {
  loginRateLimiter
};
