const pool = require("../config/db");

async function createNotification(userId, type, title, message, relatedEventId = null, relatedBookingId = null) {
  const query = `
    INSERT INTO notifications (user_id, type, title, message, related_event_id, related_booking_id, is_read)
    VALUES (?, ?, ?, ?, ?, ?, FALSE)
  `;
  
  const [result] = await pool.query(query, [userId, type, title, message, relatedEventId, relatedBookingId]);
  return result.insertId;
}

async function getNotifications(userId, limit = 50, offset = 0) {
  const query = `
    SELECT id, type, title, message, related_event_id, related_booking_id, is_read, created_at
    FROM notifications
    WHERE user_id = ?
    ORDER BY created_at DESC
    LIMIT ? OFFSET ?
  `;
  
  const [notifications] = await pool.query(query, [userId, limit, offset]);
  return notifications;
}

async function getUnreadNotificationsCount(userId) {
  const query = `
    SELECT COUNT(*) as count
    FROM notifications
    WHERE user_id = ? AND is_read = FALSE
  `;
  
  const [result] = await pool.query(query, [userId]);
  return result[0].count;
}

async function markNotificationAsRead(notificationId) {
  const query = `
    UPDATE notifications
    SET is_read = TRUE
    WHERE id = ?
  `;
  
  const [result] = await pool.query(query, [notificationId]);
  return result.affectedRows > 0;
}

async function markAllNotificationsAsRead(userId) {
  const query = `
    UPDATE notifications
    SET is_read = TRUE
    WHERE user_id = ? AND is_read = FALSE
  `;
  
  const [result] = await pool.query(query, [userId]);
  return result.affectedRows;
}

async function deleteNotification(notificationId) {
  const query = `
    DELETE FROM notifications
    WHERE id = ?
  `;
  
  const [result] = await pool.query(query, [notificationId]);
  return result.affectedRows > 0;
}

async function deleteOldNotifications(userId, daysOld = 30) {
  const query = `
    DELETE FROM notifications
    WHERE user_id = ? AND created_at < DATE_SUB(NOW(), INTERVAL ? DAY)
  `;
  
  const [result] = await pool.query(query, [userId, daysOld]);
  return result.affectedRows;
}

module.exports = {
  createNotification,
  getNotifications,
  getUnreadNotificationsCount,
  markNotificationAsRead,
  markAllNotificationsAsRead,
  deleteNotification,
  deleteOldNotifications
};
