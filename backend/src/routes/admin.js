const router = require('express').Router();
const { authenticate, requireRole } = require('../middleware/auth');
const A = require('../controllers/adminController');

router.use(authenticate, requireRole('ADMIN'));

router.get('/departments',  A.getDepartments);

router.get('/employees',           A.getEmployees);
router.get('/employees/:id',       A.getEmployee);
router.post('/employees',          A.createEmployee);
router.put('/employees/:id',       A.updateEmployee);
router.delete('/employees/:id',    A.deleteEmployee);

router.get('/leave-requests',              A.getLeaveRequests);
router.patch('/leave-requests/:id/status', A.updateLeaveStatus);
router.delete('/leave-requests/:id',       A.deleteLeaveRequest);

router.get('/reports/department-leaves', A.departmentSummary);

module.exports = router;
