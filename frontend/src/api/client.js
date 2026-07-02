const BASE = '/api';

function getToken() { return localStorage.getItem('token'); }

async function request(path, options = {}) {
  const headers = { 'Content-Type': 'application/json' };
  const token = getToken();
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const res = await fetch(`${BASE}${path}`, { ...options, headers: { ...headers, ...options.headers } });
  let body = null;
  try { body = await res.json(); } catch { /* empty */ }

  if (!res.ok) {
    const err = new Error(body?.error || `Request failed ${res.status}`);
    err.details = body?.details;
    err.status  = res.status;
    throw err;
  }
  return body;
}

const get  = (path)         => request(path);
const post = (path, data)   => request(path, { method: 'POST',   body: JSON.stringify(data) });
const put  = (path, data)   => request(path, { method: 'PUT',    body: JSON.stringify(data) });
const patch= (path, data)   => request(path, { method: 'PATCH',  body: JSON.stringify(data) });
const del  = (path)         => request(path, { method: 'DELETE' });

const qs = (p) => '?' + new URLSearchParams(
  Object.fromEntries(Object.entries(p).filter(([,v]) => v !== '' && v != null))
).toString();

export const authApi = {
  signup: (d)  => post('/auth/signup', d),
  signin: (d)  => post('/auth/signin', d),
  me:     ()   => get('/auth/me'),
  getDepartments: () => get('/auth/departments'),
};

export const adminApi = {
  getDepartments:    ()   => get('/admin/departments'),
  getEmployees:      (p)  => get('/admin/employees' + qs(p)),
  getEmployee:       (id) => get(`/admin/employees/${id}`),
  createEmployee:    (d)  => post('/admin/employees', d),
  updateEmployee:    (id,d)=> put(`/admin/employees/${id}`, d),
  deleteEmployee:    (id) => del(`/admin/employees/${id}`),
  getLeaveRequests:  (p)  => get('/admin/leave-requests' + qs(p)),
  updateLeaveStatus: (id,d)=> patch(`/admin/leave-requests/${id}/status`, d),
  deleteLeave:       (id) => del(`/admin/leave-requests/${id}`),
  getReport:         ()   => get('/admin/reports/department-leaves'),
};

export const employeeApi = {
  getDashboard:      ()   => get('/employee/dashboard'),
  getProfile:        ()   => get('/employee/profile'),
  updateProfile:     (d)  => put('/employee/profile', d),
  getLeaveRequests:  (p)  => get('/employee/leave-requests' + qs(p)),
  createLeave:       (d)  => post('/employee/leave-requests', d),
  cancelLeave:       (id) => del(`/employee/leave-requests/${id}`),
};
