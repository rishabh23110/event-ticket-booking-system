const jwt = require('jsonwebtoken');
const pool = require('../config/db');
const asyncHandler = require('./asyncHandler');

const requireAuth = asyncHandler(async (req, res, next) => {
  const authorization = req.headers.authorization || '';
  const token = authorization.startsWith('Bearer ') ? authorization.slice(7) : null;

  if (!token) {
    return res.status(401).json({ message: 'Please log in to continue.' });
  }

  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET);
  } catch (error) {
    return res.status(401).json({ message: 'Your session is invalid or has expired. Please log in again.' });
  }

  const result = await pool.query(
    'SELECT id, name, email, role FROM users WHERE id = $1',
    [payload.id]
  );

  if (result.rowCount === 0) {
    return res.status(401).json({ message: 'Your account could not be found. Please log in again.' });
  }

  req.user = result.rows[0];
  next();
});

function requireAdmin(req, res, next) {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ message: 'Only an admin can perform this action.' });
  }
  next();
}

module.exports = { requireAuth, requireAdmin };
