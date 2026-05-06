const express = require('express');
const { param } = require('express-validator');
const receiptController = require('../controllers/receiptController');
const authMiddleware = require('../middlewares/authMiddleware');

const router = express.Router();

// All receipt routes require authentication
router.use(authMiddleware);

// Get receipt data for a booking
router.get('/:bookingId/data', [
  param('bookingId').isInt().withMessage('Valid booking ID is required')
], receiptController.getReceiptData);

// Generate and send receipt via email
router.post('/:bookingId/generate', [
  param('bookingId').isInt().withMessage('Valid booking ID is required')
], receiptController.generateReceipt);

// Download PDF receipt
router.get('/:bookingId/download', [
  param('bookingId').isInt().withMessage('Valid booking ID is required')
], receiptController.downloadReceipt);

module.exports = router;