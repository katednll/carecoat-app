const express = require('express');
const path = require('path');
const crypto = require('crypto');
const helmet = require('helmet');
const cookieParser = require('cookie-parser');
const jwt = require('jsonwebtoken');
const QRCode = require('qrcode');

const { db } = require('./data/db');
const { requireAuth, requireRole, optionalAuth } = require('./middleware/auth');
const { attachCsrfToken, verifyCsrfToken } = require('./middleware/csrf');
const { loginRateLimiter } = require('./middleware/rateLimit');
const {
  validateRegistration,
  validateLogin,
  validateServiceRequest,
  validateContact
} = require('./middleware/validate');

const app = express();
const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'replace_me';

// Security headers. In production behind HTTPS this helps reduce common attacks.
app.use(helmet({
  contentSecurityPolicy: false
}));

app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use(cookieParser());

// HTTPS enforcement. In production, redirect HTTP to HTTPS.
app.use((req, res, next) => {
  const isProduction = process.env.NODE_ENV === 'production';
  const forwardedProto = req.headers['x-forwarded-proto'];

  if (isProduction && forwardedProto && forwardedProto !== 'https') {
    return res.redirect(`[${req.headers.host}${req.url}](https://${req.headers.host}${req.url})`);
  }

  next();
});

app.use(optionalAuth);
app.use(attachCsrfToken);
app.use(express.static(path.join(__dirname, 'public')));

// Helper: password hashing using scrypt from Node crypto.
// This is safer than plain hashing and avoids storing raw passwords.
function hashPassword(password, salt = crypto.randomBytes(16).toString('hex')) {
  return new Promise((resolve, reject) => {
    crypto.scrypt(password, salt, 64, (err, derivedKey) => {
      if (err) return reject(err);
      resolve(`${salt}:${derivedKey.toString('hex')}`);
    });
  });
}

function verifyPassword(password, storedHash) {
  return new Promise((resolve, reject) => {
    const [salt, key] = storedHash.split(':');
    crypto.scrypt(password, salt, 64, (err, derivedKey) => {
      if (err) return reject(err);

      const storedBuffer = Buffer.from(key, 'hex');
      const derivedBuffer = Buffer.from(derivedKey.toString('hex'), 'hex');

      if (storedBuffer.length !== derivedBuffer.length) {
        return resolve(false);
      }

      resolve(crypto.timingSafeEqual(storedBuffer, derivedBuffer));
    });
  });
}

function signToken(user) {
  return jwt.sign(
    {
      sub: user.id,
      username: user.username,
      role: user.role
    },
    JWT_SECRET,
    { expiresIn: '2h' }
  );
}

// Basic CAPTCHA placeholder.
// In production, verify Google reCAPTCHA or hCaptcha server-side.
function verifyCaptcha(captchaValue) {
  return captchaValue === '7';
}

app.get('/api/config', async (req, res) => {
  const portfolioUrl = '[carecoatpainting.com.au](https://carecoatpainting.com.au)';

  const qrCodeDataUrl = await QRCode.toDataURL(portfolioUrl);

  res.json({
    csrfToken: res.locals.csrfToken,
    user: req.user || null,
    qrCodeDataUrl,
    portfolioUrl
  });
});

app.post('/api/register', verifyCsrfToken, validateRegistration, async (req, res) => {
  try {
    const { username, email, password } = req.body;

    const existingUser = db.users.find(
      (u) => u.email.toLowerCase() === email.toLowerCase() || u.username.toLowerCase() === username.toLowerCase()
    );

    if (existingUser) {
      return res.status(409).json({ error: 'An account with that username or email already exists.' });
    }

    const passwordHash = await hashPassword(password);

    const user = {
      id: crypto.randomUUID(),
      username,
      email,
      passwordHash,
      role: 'customer',
      createdAt: new Date().toISOString()
    };

    db.users.push(user);

    res.status(201).json({
      message: 'Registration successful. You can now log in.'
    });
  } catch (error) {
    res.status(500).json({ error: 'Something went wrong during registration.' });
  }
});

app.post('/api/login', loginRateLimiter, verifyCsrfToken, validateLogin, async (req, res) => {
  try {
    const { identity, password } = req.body;

    const user = db.users.find(
      (u) =>
        u.email.toLowerCase() === identity.toLowerCase() ||
        u.username.toLowerCase() === identity.toLowerCase()
    );

    if (!user) {
      return res.status(401).json({ error: 'Invalid login credentials.' });
    }

    const valid = await verifyPassword(password, user.passwordHash);

    if (!valid) {
      return res.status(401).json({ error: 'Invalid login credentials.' });
    }

    const token = signToken(user);

    // httpOnly helps prevent JavaScript from reading the cookie.
    // sameSite helps reduce CSRF risk.
    res.cookie('token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 2 * 60 * 60 * 1000
    });

    res.json({
      message: 'Login successful.',
      user: {
        id: user.id,
        username: user.username,
        role: user.role
      }
    });
  } catch (error) {
    res.status(500).json({ error: 'Something went wrong during login.' });
  }
});

app.post('/api/logout', verifyCsrfToken, (req, res) => {
  res.clearCookie('token');
  res.json({ message: 'Logged out successfully.' });
});

app.get('/api/me', requireAuth, (req, res) => {
  res.json({ user: req.user });
});

app.post('/api/contact', verifyCsrfToken, validateContact, (req, res) => {
  try {
    const { name, email, message, captcha } = req.body;

    if (!verifyCaptcha(captcha)) {
      return res.status(400).json({ error: 'CAPTCHA failed. Please answer the anti-spam question correctly.' });
    }

    db.contacts.push({
      id: crypto.randomUUID(),
      name,
      email,
      message,
      createdAt: new Date().toISOString()
    });

    res.json({ message: 'Your message has been sent successfully.' });
  } catch (error) {
    res.status(500).json({ error: 'Unable to send your message right now.' });
  }
});

app.post('/api/service-requests', requireAuth, verifyCsrfToken, validateServiceRequest, (req, res) => {
  try {
    const { serviceType, location, preferredDate, details } = req.body;

    const request = {
      id: crypto.randomUUID(),
      customerId: req.user.sub,
      customerName: req.user.username,
      serviceType,
      location,
      preferredDate,
      details,
      status: 'Pending',
      createdAt: new Date().toISOString()
    };

    db.serviceRequests.push(request);

    res.status(201).json({
      message: 'Service request submitted successfully.',
      request
    });
  } catch (error) {
    res.status(500).json({ error: 'Could not submit your service request.' });
  }
});

app.get('/api/service-requests', requireAuth, (req, res) => {
  if (req.user.role === 'admin') {
    return res.json({ requests: db.serviceRequests });
  }

  const ownRequests = db.serviceRequests.filter((r) => r.customerId === req.user.sub);
  res.json({ requests: ownRequests });
});

app.patch('/api/service-requests/:id', requireAuth, requireRole('admin'), verifyCsrfToken, (req, res) => {
  const { id } = req.params;
  const { status } = req.body;

  const allowedStatuses = ['Pending', 'In Progress', 'Completed', 'Cancelled'];

  if (!allowedStatuses.includes(status)) {
    return res.status(400).json({ error: 'Invalid status value.' });
  }

  const request = db.serviceRequests.find((r) => r.id === id);

  if (!request) {
    return res.status(404).json({ error: 'Service request not found.' });
  }

  request.status = status;
  res.json({ message: 'Request updated successfully.', request });
});

// Seed an admin for demo purposes.
// In production, create admin users through a secure provisioning process.
(async () => {
  const adminExists = db.users.find((u) => u.role === 'admin');

  if (!adminExists) {
    const passwordHash = await hashPassword('Admin123!');

    db.users.push({
      id: crypto.randomUUID(),
      username: 'admin',
      email: 'kateborja19@gmail.com',
      passwordHash,
      role: 'admin',
      createdAt: new Date().toISOString()
    });
  }
})();

app.get('/dashboard', requireAuth, requireRole('admin'), (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'dashboard.html'));
});

app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: 'Unexpected server error.' });
});

app.listen(PORT, () => {
  console.log(`CareCoat app running on port ${PORT}`);
});
