function sanitize(value) {
  return String(value)
    .replace(/[<>"'`;(){}]/g, '')
    .trim();
}

function isEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function validateRegistration(req, res, next) {
  const username = sanitize(req.body.username);
  const email = sanitize(req.body.email);
  const password = String(req.body.password || '');

  if (!username || username.length < 3) {
    return res.status(400).json({ error: 'Username must be at least 3 characters long.' });
  }

  if (!isEmail(email)) {
    return res.status(400).json({ error: 'Please enter a valid email address.' });
  }

  if (password.length < 8 || !/[A-Z]/.test(password) || !/[0-9]/.test(password)) {
    return res.status(400).json({
      error: 'Password must be at least 8 characters and include one uppercase letter and one number.'
    });
  }

  req.body.username = username;
  req.body.email = email;
  next();
}

function validateLogin(req, res, next) {
  const identity = sanitize(req.body.identity);
  const password = String(req.body.password || '');

  if (!identity || !password) {
    return res.status(400).json({ error: 'Username/email and password are required.' });
  }

  req.body.identity = identity;
  next();
}

function validateContact(req, res, next) {
  const name = sanitize(req.body.name);
  const email = sanitize(req.body.email);
  const message = sanitize(req.body.message);
  const captcha = sanitize(req.body.captcha);

  if (!name || name.length < 2) {
    return res.status(400).json({ error: 'Please enter your name.' });
  }

  if (!isEmail(email)) {
    return res.status(400).json({ error: 'Please enter a valid email address.' });
  }

  if (!message || message.length < 10) {
    return res.status(400).json({ error: 'Message must be at least 10 characters long.' });
  }

  req.body.name = name;
  req.body.email = email;
  req.body.message = message;
  req.body.captcha = captcha;

  next();
}

function validateServiceRequest(req, res, next) {
  const serviceType = sanitize(req.body.serviceType);
  const location = sanitize(req.body.location);
  const preferredDate = sanitize(req.body.preferredDate);
  const details = sanitize(req.body.details);

  if (!serviceType) {
    return res.status(400).json({ error: 'Please select a service type.' });
  }

  if (!location || location.length < 3) {
    return res.status(400).json({ error: 'Please enter a valid service location.' });
  }

  if (!preferredDate) {
    return res.status(400).json({ error: 'Please choose a preferred date.' });
  }

  if (!details || details.length < 10) {
    return res.status(400).json({ error: 'Please provide more job details.' });
  }

  req.body.serviceType = serviceType;
  req.body.location = location;
  req.body.preferredDate = preferredDate;
  req.body.details = details;

  next();
}

module.exports = {
  validateRegistration,
  validateLogin,
  validateContact,
  validateServiceRequest
};
