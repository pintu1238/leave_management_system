const router = require('express').Router();
const { authenticate, requireRole } = require('../middleware/auth');
const E = require('../controllers/employeeController');

router.use(authenticate, requireRole('EMPLOYEE'));

router.get('/dashboard',                E.getDashboard);
router.get('/profile',                  E.getProfile);
router.put('/profile',                  E.updateProfile);
router.get('/leave-requests',           E.getMyLeaveRequests);
router.post('/leave-requests',          E.createLeaveRequest);
router.delete('/leave-requests/:id',    E.cancelLeaveRequest);

module.exports = router;
