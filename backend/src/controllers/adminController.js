const bcrypt     = require('bcryptjs');
const pool       = require('../db');
const ApiError   = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

// ── helpers
function parsePage(q) {
  const page  = Math.max(1, parseInt(q.page  || '1', 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(q.limit || '10', 10) || 10));
  return { page, limit, offset: (page - 1) * limit };
}


// DEPARTMENTS

const getDepartments = asyncHandler(async (_req, res) => {
  const r = await pool.query('SELECT * FROM departments ORDER BY name');
  res.json(r.rows);
});

// ─────────────────────────────────────────────────────────────
// EMPLOYEES  (Admin manages)
// ─────────────────────────────────────────────────────────────
const getEmployees = asyncHandler(async (req, res) => {
  const { page, limit, offset } = parsePage(req.query);
  const { search, departmentId, status } = req.query;

  const conds = []; const params = [];
  if (search) {
    params.push(`%${search.toLowerCase()}%`);
    conds.push(`(LOWER(e.first_name) LIKE $${params.length} OR LOWER(e.last_name) LIKE $${params.length} OR LOWER(e.email) LIKE $${params.length})`);
  }
  if (departmentId) { params.push(Number(departmentId)); conds.push(`e.department_id=$${params.length}`); }
  if (status)       { params.push(status.toUpperCase());  conds.push(`e.status=$${params.length}`); }

  const where = conds.length ? 'WHERE ' + conds.join(' AND ') : '';
  const total = Number((await pool.query(`SELECT COUNT(*) FROM employees e ${where}`, params)).rows[0].count);

  const data = await pool.query(
    `SELECT e.id,e.employee_code,e.first_name,e.last_name,e.email,e.designation,
            e.phone,e.status,e.joining_date,e.created_at,
            d.id AS department_id, d.name AS department_name,
            u.id AS user_id
     FROM employees e
     JOIN departments d ON d.id=e.department_id
     JOIN users u ON u.id=e.user_id
     ${where}
     ORDER BY e.id DESC
     LIMIT $${params.length+1} OFFSET $${params.length+2}`,
    [...params, limit, offset]
  );

  res.json({ data: data.rows, pagination: { page, limit, total, totalPages: Math.ceil(total/limit)||1 } });
});

const getEmployee = asyncHandler(async (req, res) => {
  const r = await pool.query(
    `SELECT e.*,d.name AS department_name FROM employees e
     JOIN departments d ON d.id=e.department_id WHERE e.id=$1`, [req.params.id]);
  if (!r.rowCount) throw new ApiError(404, 'Employee not found.');
  res.json(r.rows[0]);
});

/**
 * POST /api/admin/employees  – Admin creates an employee account
 */
const createEmployee = asyncHandler(async (req, res) => {
  const { first_name, last_name, email, password, department_id, designation, phone, joining_date } = req.body;
  const errs = [];
  if (!first_name?.trim()) errs.push('first_name required.');
  if (!last_name?.trim())  errs.push('last_name required.');
  if (!email?.trim())      errs.push('email required.');
  if (!password || password.length < 6) errs.push('password min 6 chars.');
  if (!department_id)      errs.push('department_id required.');
  if (!designation?.trim()) errs.push('designation required.');
  if (errs.length) throw new ApiError(400, 'Validation failed.', errs);

  const exists = await pool.query('SELECT id FROM users WHERE email=$1',[email.toLowerCase()]);
  if (exists.rowCount) throw new ApiError(409,'Email already registered.');

  const deptCheck = await pool.query('SELECT id FROM departments WHERE id=$1',[Number(department_id)]);
  if (!deptCheck.rowCount) throw new ApiError(400,'Invalid department_id.');

  const hash = await bcrypt.hash(password, 12);
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const uRes = await client.query(
      `INSERT INTO users(email,password_hash,role) VALUES($1,$2,'EMPLOYEE') RETURNING id,email,role`,
      [email.toLowerCase(), hash]
    );
    const u = uRes.rows[0];
    const cnt = Number((await client.query('SELECT COUNT(*) FROM employees')).rows[0].count);
    const code = `EMP${String(cnt+1).padStart(3,'0')}`;
    const eRes = await client.query(
      `INSERT INTO employees(user_id,department_id,employee_code,first_name,last_name,email,designation,phone,joining_date)
       VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *`,
      [u.id,Number(department_id),code,first_name.trim(),last_name.trim(),email.toLowerCase(),
       designation.trim(),phone?.trim()||null, joining_date||new Date().toISOString().slice(0,10)]
    );
    await client.query('COMMIT');
    res.status(201).json({ ...eRes.rows[0], user: u });
  } catch(err){ await client.query('ROLLBACK'); throw err; }
  finally { client.release(); }
});

/**
 * PUT /api/admin/employees/:id
 */
const updateEmployee = asyncHandler(async (req, res) => {
  const { first_name, last_name, designation, phone, department_id, status, joining_date } = req.body;
  const eCheck = await pool.query('SELECT id FROM employees WHERE id=$1',[req.params.id]);
  if (!eCheck.rowCount) throw new ApiError(404,'Employee not found.');

  const r = await pool.query(
    `UPDATE employees SET
       first_name    = COALESCE(NULLIF($1,''), first_name),
       last_name     = COALESCE(NULLIF($2,''), last_name),
       designation   = COALESCE(NULLIF($3,''), designation),
       phone         = COALESCE($4, phone),
       department_id = COALESCE($5, department_id),
       status        = COALESCE(NULLIF($6,''), status),
       joining_date  = COALESCE($7, joining_date)
     WHERE id=$8
     RETURNING *`,
    [first_name||null, last_name||null, designation||null, phone||null,
     department_id?Number(department_id):null, status||null,
     joining_date||null, req.params.id]
  );
  res.json(r.rows[0]);
});

/**
 * DELETE /api/admin/employees/:id  – removes employee + user account
 */
const deleteEmployee = asyncHandler(async (req, res) => {
  const eRes = await pool.query('SELECT user_id FROM employees WHERE id=$1',[req.params.id]);
  if (!eRes.rowCount) throw new ApiError(404,'Employee not found.');
  // Cascade: deleting user deletes employee (FK ON DELETE CASCADE)
  await pool.query('DELETE FROM users WHERE id=$1',[eRes.rows[0].user_id]);
  res.json({ message: 'Employee deleted successfully.' });
});

// ─────────────────────────────────────────────────────────────
// LEAVE REQUESTS  (Admin view + approve/reject)
// ─────────────────────────────────────────────────────────────
const getLeaveRequests = asyncHandler(async (req, res) => {
  const { page, limit, offset } = parsePage(req.query);
  const { status, departmentId, employeeId, from, to } = req.query;

  const conds=[]; const params=[];
  if (status)       { params.push(status.toUpperCase()); conds.push(`lr.status=$${params.length}`); }
  if (departmentId) { params.push(Number(departmentId)); conds.push(`e.department_id=$${params.length}`); }
  if (employeeId)   { params.push(Number(employeeId));   conds.push(`lr.employee_id=$${params.length}`); }
  if (from)         { params.push(from);                 conds.push(`lr.start_date>=$${params.length}`); }
  if (to)           { params.push(to);                   conds.push(`lr.end_date<=$${params.length}`); }

  const where = conds.length ? 'WHERE '+conds.join(' AND ') : '';
  const total = Number((await pool.query(
    `SELECT COUNT(*) FROM leave_requests lr JOIN employees e ON e.id=lr.employee_id ${where}`, params
  )).rows[0].count);

  const data = await pool.query(
    `SELECT lr.*,
            e.first_name,e.last_name,e.employee_code,
            d.id AS department_id, d.name AS department_name
     FROM leave_requests lr
     JOIN employees e ON e.id=lr.employee_id
     JOIN departments d ON d.id=e.department_id
     ${where}
     ORDER BY lr.created_at DESC
     LIMIT $${params.length+1} OFFSET $${params.length+2}`,
    [...params, limit, offset]
  );

  res.json({ data: data.rows, pagination:{ page, limit, total, totalPages: Math.ceil(total/limit)||1 } });
});

/**
 * PATCH /api/admin/leave-requests/:id/status
 */
const updateLeaveStatus = asyncHandler(async (req, res) => {
  const { status, admin_note } = req.body;
  if (!['APPROVED','REJECTED'].includes(status?.toUpperCase?.()))
    throw new ApiError(400,'status must be APPROVED or REJECTED.');

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const lock = await client.query('SELECT id,status FROM leave_requests WHERE id=$1 FOR UPDATE',[req.params.id]);
    if (!lock.rowCount) throw new ApiError(404,'Leave request not found.');
    if (lock.rows[0].status !== 'PENDING')
      throw new ApiError(409,`Request already ${lock.rows[0].status}.`);

    const r = await client.query(
      `UPDATE leave_requests SET status=$1,approved_by=$2,approved_at=NOW(),admin_note=$3
       WHERE id=$4 RETURNING *`,
      [status.toUpperCase(), req.user.email, admin_note||null, req.params.id]
    );
    await client.query('COMMIT');
    res.json(r.rows[0]);
  } catch(err){ await client.query('ROLLBACK'); throw err; }
  finally { client.release(); }
});

/**
 * DELETE /api/admin/leave-requests/:id
 */
const deleteLeaveRequest = asyncHandler(async (req, res) => {
  const r = await pool.query('DELETE FROM leave_requests WHERE id=$1 RETURNING id',[req.params.id]);
  if (!r.rowCount) throw new ApiError(404,'Leave request not found.');
  res.json({ message: 'Leave request deleted.' });
});

// ─────────────────────────────────────────────────────────────
// REPORTS
// ─────────────────────────────────────────────────────────────
const departmentSummary = asyncHandler(async (_req, res) => {
  const r = await pool.query(`
    SELECT d.id AS department_id, d.name AS department_name,
           COUNT(DISTINCT e.id)::int AS total_employees,
           COUNT(lr.id)::int AS total_requests,
           COUNT(lr.id) FILTER(WHERE lr.status='PENDING')::int  AS pending,
           COUNT(lr.id) FILTER(WHERE lr.status='APPROVED')::int AS approved,
           COUNT(lr.id) FILTER(WHERE lr.status='REJECTED')::int AS rejected
    FROM departments d
    LEFT JOIN employees e ON e.department_id=d.id
    LEFT JOIN leave_requests lr ON lr.employee_id=e.id
    GROUP BY d.id,d.name ORDER BY d.name`);
  res.json(r.rows);
});

module.exports = {
  getDepartments, getEmployees, getEmployee,
  createEmployee, updateEmployee, deleteEmployee,
  getLeaveRequests, updateLeaveStatus, deleteLeaveRequest,
  departmentSummary,
};
