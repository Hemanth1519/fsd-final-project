const express = require("express");
const router = express.Router();
const notificationController = require("../controllers/notificationController");
const authMiddleware = require("../middlewares/authMiddleware");

// All routes require authentication
router.use(authMiddleware);

// Get all notifications
router.get("/", notificationController.getUserNotifications);

// Get unread count
router.get("/unread-count", notificationController.getUnreadCount);

// Create test notifications (for testing) - must be before parametrized routes
router.post("/test/generate", notificationController.createTestNotifications);

// Mark all notifications as read - must be before parametrized routes
router.put("/read-all", notificationController.markAllAsRead);

// Mark specific notification as read
router.put("/:notificationId/read", notificationController.markAsRead);

// Delete a notification
router.delete("/:notificationId", notificationController.deleteNotification);

module.exports = router;
