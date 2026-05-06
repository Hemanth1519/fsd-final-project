const otpGenerator = require('otp-generator');
const OTPVerification = require('../models/otpModel');
const emailService = require('../services/emailService');
const { validationResult } = require('express-validator');

function createOtpResponse({ message, otpId, expiresAt, emailResult, email, otpCode }) {
  const isDevelopment = process.env.NODE_ENV !== 'production';
  const allowDevOtp = process.env.ALLOW_DEV_OTP === 'true';
  const emailSent = Boolean(emailResult?.sent);
  const showDevOtp = !emailSent && (isDevelopment || allowDevOtp);

  return {
    message,
    otpId,
    expiresAt,
    email,
    emailSent,
    deliveryMessage: emailSent
      ? `OTP sent to ${email}`
      : emailResult?.reason || 'Email transport not configured',
    devOtp: showDevOtp ? otpCode : undefined
  };
}

// Generate OTP for a user
exports.generateOTP = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { purpose = 'login' } = req.body;
    const userId = req.user.id;
    const email = req.user.email;

    // Generate a 6-digit numeric OTP
    const otpCode = otpGenerator.generate(6, {
      digits: true,
      lowerCaseAlphabets: false,
      upperCaseAlphabets: false,
      specialChars: false
    });

    // Set expiration time (5 minutes from now)
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000);

    // Save OTP to database
    const otpId = await OTPVerification.create(userId, email, otpCode, purpose, expiresAt);

    // Send OTP via email
    let emailResult = { sent: false, reason: 'Email transport not configured' };
    try {
      emailResult = await emailService.sendOTP(email, otpCode, purpose);
    } catch (emailError) {
      console.error('Failed to send OTP email:', emailError);
      emailResult = { sent: false, reason: emailError.message };
    }

    res.status(200).json(createOtpResponse({
      message: emailResult.sent ? 'OTP generated and sent successfully' : 'OTP generated',
      otpId,
      expiresAt,
      emailResult,
      email,
      otpCode
    }));
  } catch (error) {
    console.error('Error generating OTP:', error);
    res.status(500).json({ message: 'Failed to generate OTP' });
  }
};

// Verify OTP
exports.verifyOTP = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { otpCode, purpose = 'login' } = req.body;
    const userId = req.user.id;
    const email = req.user.email;

    // Find valid OTP
    const otpRecord = await OTPVerification.findValidOTP(userId, email, otpCode, purpose);

    if (!otpRecord) {
      return res.status(400).json({ message: 'Invalid or expired OTP' });
    }

    // Mark OTP as used
    await OTPVerification.markAsUsed(otpRecord.id);

    res.status(200).json({
      message: 'OTP verified successfully',
      verified: true
    });
  } catch (error) {
    console.error('Error verifying OTP:', error);
    res.status(500).json({ message: 'Failed to verify OTP' });
  }
};

// Resend OTP
exports.resendOTP = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { purpose = 'login' } = req.body;
    const userId = req.user.id;
    const email = req.user.email;

    // Clean up expired OTPs first
    await OTPVerification.cleanupExpired();

    // Generate new OTP
    const otpCode = otpGenerator.generate(6, {
      digits: true,
      lowerCaseAlphabets: false,
      upperCaseAlphabets: false,
      specialChars: false
    });

    const expiresAt = new Date(Date.now() + 5 * 60 * 1000);
    const otpId = await OTPVerification.create(userId, email, otpCode, purpose, expiresAt);

    // Send OTP via email
    let emailResult = { sent: false, reason: 'Email transport not configured' };
    try {
      emailResult = await emailService.sendOTP(email, otpCode, purpose);
    } catch (emailError) {
      console.error('Failed to resend OTP email:', emailError);
      emailResult = { sent: false, reason: emailError.message };
    }

    res.status(200).json(createOtpResponse({
      message: emailResult.sent ? 'OTP resent successfully' : 'OTP generated',
      otpId,
      expiresAt,
      emailResult,
      email,
      otpCode
    }));
  } catch (error) {
    console.error('Error resending OTP:', error);
    res.status(500).json({ message: 'Failed to resend OTP' });
  }
};
