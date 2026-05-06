const express = require('express');
const { body } = require('express-validator');
const otpController = require('../controllers/otpController');
const authMiddleware = require('../middlewares/authMiddleware');

const router = express.Router();

router.use(authMiddleware);

// Generate OTP
router.post('/generate', [
  body('purpose').optional().isIn(['login', 'booking', 'payment']).withMessage('Invalid purpose')
], otpController.generateOTP);

// Verify OTP
router.post('/verify', [
  body('otpCode').isLength({ min: 4, max: 10 }).withMessage('OTP code must be 4-10 characters'),
  body('purpose').optional().isIn(['login', 'booking', 'payment']).withMessage('Invalid purpose')
], otpController.verifyOTP);

// Resend OTP
router.post('/resend', [
  body('purpose').optional().isIn(['login', 'booking', 'payment']).withMessage('Invalid purpose')
], otpController.resendOTP);

module.exports = router;
