const jwt     = require('jsonwebtoken');
const ApiError = require('../utils/ApiError');

/**
 * Verifies the JWT from the Authorization header.
 * Attaches { id, email, role } to req.user.
 */
function authenticate(req, res, next) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    return next(new ApiError(401, 'No token provided. Please sign in.'));
  }
  const token = header.slice(7);
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET || 'dev_secret_change_me');
    req.user = payload;          // { id, email, role }
    next();
  } catch {
    next(new ApiError(401, 'Invalid or expired token. Please sign in again.'));
  }
}

/**
 * Role guard factory – use after authenticate().
 * requireRole('ADMIN') or requireRole('EMPLOYEE')
 */
function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return next(new ApiError(403, 'Access denied. Insufficient permissions.'));
    }
    next();
  };
}

module.exports = { authenticate, requireRole };
