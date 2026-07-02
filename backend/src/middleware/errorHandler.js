const ApiError = require('../utils/ApiError');

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  if (err instanceof ApiError) {
    return res.status(err.statusCode).json({ error: err.message, details: err.details || undefined });
  }
  if (err.code === '23505') return res.status(409).json({ error: 'Duplicate value – already exists.' });
  if (err.code === '23503') return res.status(400).json({ error: 'Referenced record does not exist.' });

  console.error('Unhandled error:', err);
  return res.status(500).json({ error: 'Internal server error.' });
}

function notFound(req, res) {
  res.status(404).json({ error: `Route ${req.method} ${req.originalUrl} not found.` });
}

module.exports = { errorHandler, notFound };
