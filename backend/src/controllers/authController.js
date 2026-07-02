const bcrypt     = require('bcryptjs');
const jwt        = require('jsonwebtoken');
const pool       = require('../db');
const ApiError   = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

function signToken(user) {
  return jwt.sign(
    { id: user.id, email: user.email, role: user.role },
    process.env.JWT_SECRET || 'dev_secret_change_me',
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
}

/**
 * POST /api/auth/signup
 * Only EMPLOYEE sign-up is public. Admin is created via seed.
 * Body: { first_name, last_name, email, password, department_id, designation, phone? }
 */
const signup = asyncHandler(async (req, res) => {
  const { first_name, last_name, email, password, department_id, designation, phone } = req.body;

  const errs = [];
  if (!first_name?.trim()) errs.push('first_name is required.');
  if (!last_name?.trim())  errs.push('last_name is required.');
  if (!email?.trim())      errs.push('email is required.');
  if (!password || password.length < 6) errs.push('password must be at least 6 characters.');
  if (!department_id || isNaN(Number(department_id))) errs.push('department_id is required.');
  if (!designation?.trim()) errs.push('designation is required.');
  if (errs.length) throw new ApiError(400, 'Validation failed.', errs);

  // check email unique
  const exists = await pool.query('SELECT id FROM users WHERE email=$1', [email.toLowerCase()]);
  if (exists.rowCount > 0) throw new ApiError(409, 'Email already registered.');

  const deptCheck = await pool.query('SELECT id FROM departments WHERE id=$1', [Number(department_id)]);
  if (deptCheck.rowCount === 0) throw new ApiError(400, 'Invalid department_id.');

  const hash = await bcrypt.hash(password, 12);

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const uRes = await client.query(
      `INSERT INTO users(email,password_hash,role) VALUES($1,$2,'EMPLOYEE') RETURNING id,email,role,created_at`,
      [email.toLowerCase(), hash]
    );
    const user = uRes.rows[0];

    // auto-generate employee_code
    const countRes = await client.query('SELECT COUNT(*) AS cnt FROM employees');
    const code = `EMP${String(Number(countRes.rows[0].cnt) + 1).padStart(3, '0')}`;

    const eRes = await client.query(
      `INSERT INTO employees(user_id,department_id,employee_code,first_name,last_name,email,designation,phone)
       VALUES($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`,
      [user.id, Number(department_id), code, first_name.trim(), last_name.trim(),
       email.toLowerCase(), designation.trim(), phone?.trim() || null]
    );

    await client.query('COMMIT');

    const token = signToken(user);
    res.status(201).json({
      token,
      user: { id: user.id, email: user.email, role: user.role },
      employee: eRes.rows[0],
    });
  } catch(err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
});

/**
 * POST /api/auth/signin
 * Body: { email, password }
 */
const signin = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) throw new ApiError(400, 'email and password are required.');

  const uRes = await pool.query('SELECT * FROM users WHERE email=$1', [email.toLowerCase()]);
  if (uRes.rowCount === 0) throw new ApiError(401, 'Invalid email or password.');

  const user = uRes.rows[0];
  const match = await bcrypt.compare(password, user.password_hash);
  if (!match) throw new ApiError(401, 'Invalid email or password.');

  // If employee, fetch profile too
  let employee = null;
  if (user.role === 'EMPLOYEE') {
    const eRes = await pool.query(
      `SELECT e.*, d.name AS department_name
       FROM employees e JOIN departments d ON d.id=e.department_id
       WHERE e.user_id=$1`, [user.id]
    );
    employee = eRes.rows[0] || null;
  }

  const token = signToken(user);
  res.json({
    token,
    user: { id: user.id, email: user.email, role: user.role },
    employee,
  });
});

/**
 * GET /api/auth/me  – return current user info
 */
const me = asyncHandler(async (req, res) => {
  const uRes = await pool.query('SELECT id,email,role,created_at FROM users WHERE id=$1', [req.user.id]);
  if (uRes.rowCount === 0) throw new ApiError(404, 'User not found.');

  let employee = null;
  if (req.user.role === 'EMPLOYEE') {
    const eRes = await pool.query(
      `SELECT e.*, d.name AS department_name
       FROM employees e JOIN departments d ON d.id=e.department_id
       WHERE e.user_id=$1`, [req.user.id]
    );
    employee = eRes.rows[0] || null;
  }

  res.json({ user: uRes.rows[0], employee });
});

module.exports = { signup, signin, me };
