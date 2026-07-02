const router = require('express').Router();
const { signup, signin, me } = require('../controllers/authController');
const { authenticate } = require('../middleware/auth');
const pool = require('../db');                          // ← ADD

router.post('/signup', signup);
router.post('/signin', signin);
router.get('/me', authenticate, me);

// Public route — signup form ke liye departments chahiye
router.get('/departments', async (_req, res) => {      // ← ADD
  const r = await pool.query('SELECT id, name FROM departments ORDER BY name');
  res.json(r.rows);
});

module.exports = router;