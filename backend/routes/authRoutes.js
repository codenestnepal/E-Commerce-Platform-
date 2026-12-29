const express = require('express');
const { signup, login, forgotPassword, resetPassword, getMe } = require('../controllers/authController');
const { signupValidation, loginValidation } = require('../middleware/authValidation');

const router = express.Router();

// Public auth routes
router.post('/signup', signupValidation, signup);
router.post('/login', loginValidation, login);
router.post('/forgot-password', forgotPassword);
router.post('/reset-password', resetPassword);
router.get('/me', getMe);

// Admin auth route
router.post('/admin/login', require('../controllers/adminController').adminLogin);

module.exports = router;
