const crypto = require('crypto');

function attachCsrfToken(req, res, next) {
  let csrfToken = req.cookies.csrfToken;

  if (!csrfToken) {
    csrfToken = crypto.randomBytes(32).toString('hex');

    // Not httpOnly because the frontend must read and send it in a header.
    // This is the double-submit cookie pattern.
    res.cookie('csrfToken', csrfToken, {
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict'
    });
  }

  res.locals.csrfToken = csrfToken;
  next();
}

function verifyCsrfToken(req, res, next) {
  const cookieToken = req.cookies.csrfToken;
  const headerToken = req.headers['x-csrf-token'];

  if (!cookieToken || !headerToken || cookieToken !== headerToken) {
    return res.status(403).json({ error: 'CSRF validation failed.' });
  }

  next();
}

module.exports = {
  attachCsrfToken,
  verifyCsrfToken
};
