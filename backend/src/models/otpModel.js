const db = require('../config/db');

class OTPVerification {
  // Create a new OTP verification record
  static async create(userId, email, otpCode, purpose, expiresAt) {
    const query = `
      INSERT INTO otp_verifications (user_id, email, otp_code, purpose, expires_at)
      VALUES (?, ?, ?, ?, ?)
    `;
    const [result] = await db.execute(query, [userId, email, otpCode, purpose, expiresAt]);
    return result.insertId;
  }

  // Find OTP by user ID, email, and purpose (for verification)
  static async findValidOTP(userId, email, otpCode, purpose) {
    const query = `
      SELECT * FROM otp_verifications
      WHERE user_id = ? AND email = ? AND otp_code = ? AND purpose = ?
      AND is_used = FALSE AND expires_at > NOW()
      ORDER BY created_at DESC LIMIT 1
    `;
    const [rows] = await db.execute(query, [userId, email, otpCode, purpose]);
    return rows[0];
  }

  // Mark OTP as used
  static async markAsUsed(id) {
    const query = 'UPDATE otp_verifications SET is_used = TRUE WHERE id = ?';
    await db.execute(query, [id]);
  }

  // Clean up expired OTPs
  static async cleanupExpired() {
    const query = 'DELETE FROM otp_verifications WHERE expires_at < NOW()';
    await db.execute(query);
  }

  // Get OTP by ID
  static async findById(id) {
    const query = 'SELECT * FROM otp_verifications WHERE id = ?';
    const [rows] = await db.execute(query, [id]);
    return rows[0];
  }
}

module.exports = OTPVerification;