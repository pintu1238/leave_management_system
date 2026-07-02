const pool       = require('../db');
const ApiError   = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');


// PROFILE


/** GET /api/employee/profile */
const getProfile = asyncHandler(async (req, res) => {
  const r = await pool.query(
    `SELECT e.*, d.name AS department_name
     FROM employees e
     JOIN departments d ON d.id = e.department_id
     WHERE e.user_id = $1`,
    [req.user.id]
  );
  if (!r.rowCount) throw new ApiError(404, 'Employee profile not found.');
  res.json(r.rows[0]);
});

/** PUT /api/employee/profile  – employee updates own info */
const updateProfile = asyncHandler(async (req, res) => {
  const { phone, designation } = req.body;

  const r = await pool.query(
    `UPDATE employees
        SET phone       = COALESCE($1, phone),
            designation = COALESCE(NULLIF($2,''), designation)
      WHERE user_id = $3
      RETURNING *`,
    [phone || null, designation || null, req.user.id]
  );
  if (!r.rowCount) throw new ApiError(404, 'Employee not found.');
  res.json(r.rows[0]);
});


// LEAVE REQUESTS  (own only)


/** GET /api/employee/leave-requests */
const getMyLeaveRequests = asyncHandler(async (req, res) => {
  const page   = Math.max(1,   parseInt(req.query.page  || '1',  10) || 1);
  const limit  = Math.min(50,  parseInt(req.query.limit || '10', 10) || 10);
  const offset = (page - 1) * limit;
  const { status } = req.query;

  // resolve employee row
  const eRes = await pool.query('SELECT id FROM employees WHERE user_id=$1', [req.user.id]);
  if (!eRes.rowCount) throw new ApiError(404, 'Employee profile not found.');
  const empId = eRes.rows[0].id;

  const conds  = ['lr.employee_id=$1'];
  const params = [empId];
  if (status) { params.push(status.toUpperCase()); conds.push(`lr.status=$${params.length}`); }

  const where = 'WHERE ' + conds.join(' AND ');
  const total = Number(
    (await pool.query(`SELECT COUNT(*) FROM leave_requests lr ${where}`, params)).rows[0].count
  );

  const data = await pool.query(
    `SELECT lr.* FROM leave_requests lr
     ${where}
     ORDER BY lr.created_at DESC
     LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
    [...params, limit, offset]
  );

  res.json({
    data: data.rows,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 },
  });
});

/** POST /api/employee/leave-requests */
const createLeaveRequest = asyncHandler(async (req, res) => {
  const { leave_type, start_date, end_date, reason } = req.body;
  const errs = [];
  if (!leave_type?.trim())  errs.push('leave_type is required.');
  if (!start_date)          errs.push('start_date is required.');
  if (!end_date)            errs.push('end_date is required.');
  if (!reason?.trim())      errs.push('reason is required.');
  if (start_date && end_date && end_date < start_date)
    errs.push('end_date cannot be before start_date.');
  if (errs.length) throw new ApiError(400, 'Validation failed.', errs);

  const eRes = await pool.query('SELECT id FROM employees WHERE user_id=$1', [req.user.id]);
  if (!eRes.rowCount) throw new ApiError(404, 'Employee profile not found.');
  const empId = eRes.rows[0].id;

  const totalDays =
    Math.round((new Date(end_date) - new Date(start_date)) / 86400000) + 1;

  const r = await pool.query(
    `INSERT INTO leave_requests(employee_id,leave_type,start_date,end_date,total_days,reason)
     VALUES($1,$2,$3,$4,$5,$6) RETURNING *`,
    [empId, leave_type.trim(), start_date, end_date, totalDays, reason.trim()]
  );
  res.status(201).json(r.rows[0]);
});

/** DELETE /api/employee/leave-requests/:id  – only PENDING requests can be cancelled */
const cancelLeaveRequest = asyncHandler(async (req, res) => {
  const eRes = await pool.query('SELECT id FROM employees WHERE user_id=$1', [req.user.id]);
  if (!eRes.rowCount) throw new ApiError(404, 'Employee profile not found.');

  const lr = await pool.query(
    'SELECT id,status,employee_id FROM leave_requests WHERE id=$1', [req.params.id]
  );
  if (!lr.rowCount) throw new ApiError(404, 'Leave request not found.');
  if (lr.rows[0].employee_id !== eRes.rows[0].id)
    throw new ApiError(403, 'You can only cancel your own leave requests.');
  if (lr.rows[0].status !== 'PENDING')
    throw new ApiError(409, 'Only PENDING requests can be cancelled.');

  await pool.query('DELETE FROM leave_requests WHERE id=$1', [req.params.id]);
  res.json({ message: 'Leave request cancelled successfully.' });
});

/** GET /api/employee/dashboard  – counts for dashboard cards */
const getDashboard = asyncHandler(async (req, res) => {
  const eRes = await pool.query('SELECT id FROM employees WHERE user_id=$1', [req.user.id]);
  if (!eRes.rowCount) throw new ApiError(404, 'Employee profile not found.');
  const empId = eRes.rows[0].id;

  const r = await pool.query(
    `SELECT
       COUNT(*)::int                                               AS total,
       COUNT(*) FILTER(WHERE status='PENDING')::int               AS pending,
       COUNT(*) FILTER(WHERE status='APPROVED')::int              AS approved,
       COUNT(*) FILTER(WHERE status='REJECTED')::int              AS rejected,
       COALESCE(SUM(total_days) FILTER(WHERE status='APPROVED'),0)::int AS approved_days
     FROM leave_requests WHERE employee_id=$1`,
    [empId]
  );
  res.json(r.rows[0]);
});

module.exports = {
  getProfile, updateProfile,
  getMyLeaveRequests, createLeaveRequest, cancelLeaveRequest,
  getDashboard,
};
