const notificationModel = require("../models/notificationModel");
const { validationResult } = require("express-validator");

// Get all notifications for a user
exports.getUserNotifications = async (req, res) => {
  try {
    const userId = req.user.id;
    const { page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;

    const notifications = await notificationModel.getNotifications(userId, limit, offset);
    const unreadCount = await notificationModel.getUnreadNotificationsCount(userId);

    res.json({
      success: true,
      data: {
        notifications,
        unreadCount,
        page,
        limit
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to fetch notifications",
      error: error.message
    });
  }
};

// Get unread notifications count
exports.getUnreadCount = async (req, res) => {
  try {
    const userId = req.user.id;
    const count = await notificationModel.getUnreadNotificationsCount(userId);

    res.json({
      success: true,
      data: { unreadCount: count }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to fetch unread count",
      error: error.message
    });
  }
};

// Mark a notification as read
exports.markAsRead = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }

    const { notificationId } = req.params;
    const success = await notificationModel.markNotificationAsRead(notificationId);

    if (!success) {
      return res.status(404).json({
        success: false,
        message: "Notification not found"
      });
    }

    res.json({
      success: true,
      message: "Notification marked as read"
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to update notification",
      error: error.message
    });
  }
};

// Mark all notifications as read
exports.markAllAsRead = async (req, res) => {
  try {
    const userId = req.user.id;
    const count = await notificationModel.markAllNotificationsAsRead(userId);

    res.json({
      success: true,
      message: `${count} notifications marked as read`,
      data: { count }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to update notifications",
      error: error.message
    });
  }
};

// Delete a notification
exports.deleteNotification = async (req, res) => {
  try {
    const { notificationId } = req.params;
    const success = await notificationModel.deleteNotification(notificationId);

    if (!success) {
      return res.status(404).json({
        success: false,
        message: "Notification not found"
      });
    }

    res.json({
      success: true,
      message: "Notification deleted"
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to delete notification",
      error: error.message
    });
  }
};

// Create random test notifications
exports.createTestNotifications = async (req, res) => {
  try {
    const userId = req.user.id;
    
    const notificationTypes = [
      {
        type: "booking_confirmed",
        title: "Booking Confirmed ✓",
        message: "Your booking for 'Advanced Web Development Workshop' has been confirmed with 2 tickets."
      },
      {
        type: "event_reminder",
        title: "Event Reminder 📅",
        message: "Don't miss 'Cloud Computing Seminar' happening tomorrow at 2:00 PM"
      },
      {
        type: "event_created",
        title: "New Event Available ★",
        message: "Check out our new event: 'Machine Learning Bootcamp' - Limited seats available!"
      },
      {
        type: "booking_update",
        title: "Booking Updated 🔄",
        message: "Your booking for 'DevOps Conference' has been updated. You now have 3 tickets."
      },
      {
        type: "event_cancelled",
        title: "Event Cancelled ✕",
        message: "Unfortunately, 'Blockchain Workshop' scheduled for May 15 has been cancelled."
      },
      {
        type: "seat_availability",
        title: "Seats Available 🎉",
        message: "Seats are now available for 'Cybersecurity Summit' - Reserve now!"
      },
      {
        type: "payment_received",
        title: "Payment Received ✓",
        message: "We've received your payment for 'React Advanced Concepts' workshop."
      },
      {
        type: "event_started",
        title: "Event Starting Soon ⏰",
        message: "'Data Science Masterclass' starts in 30 minutes. Join now!"
      }
    ];

    const createdNotifications = [];
    
    // Create 5 random notifications
    for (let i = 0; i < 5; i++) {
      const randomNotif = notificationTypes[Math.floor(Math.random() * notificationTypes.length)];
      
      try {
        const notifId = await notificationModel.createNotification(
          userId,
          randomNotif.type,
          randomNotif.title,
          randomNotif.message,
          null,
          null
        );
        
        createdNotifications.push({
          id: notifId,
          ...randomNotif
        });
      } catch (error) {
        console.error("Error creating notification:", error);
      }
    }

    // Emit notifications via WebSocket
    const io = req.app.locals.io;
    if (io) {
      createdNotifications.forEach((notif) => {
        io.to(`user_${userId}`).emit("notification", {
          type: notif.type,
          title: notif.title,
          message: notif.message
        });
      });
    }

    res.json({
      success: true,
      message: `Created ${createdNotifications.length} test notifications`,
      data: createdNotifications
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to create test notifications",
      error: error.message
    });
  }
};
