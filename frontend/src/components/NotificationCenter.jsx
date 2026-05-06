import React, { useState, useEffect } from 'react';
import { notificationService } from '../services/notificationService';

const NotificationCenter = () => {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [showDropdown, setShowDropdown] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);

  useEffect(() => {
    // Load initial notifications
    loadNotifications();
    loadUnreadCount();

    // Listen for real-time notifications
    const socket = notificationService.getSocket();
    if (socket) {
      notificationService.onNotification((data) => {
        // Add new notification to list
        setNotifications((prev) => [
          {
            id: Date.now(),
            title: data.title,
            message: data.message,
            type: data.type,
            is_read: false,
            created_at: new Date().toISOString()
          },
          ...prev
        ]);
        setUnreadCount((prev) => prev + 1);
      });
    }

    return () => {
      notificationService.offNotification();
    };
  }, []);

  const loadNotifications = async () => {
    setIsLoading(true);
    try {
      const response = await notificationService.getNotifications(1, 10);
      setNotifications(response.data.notifications);
    } catch (error) {
      console.error('Failed to load notifications:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const loadUnreadCount = async () => {
    try {
      const count = await notificationService.getUnreadCount();
      setUnreadCount(count);
    } catch (error) {
      console.error('Failed to load unread count:', error);
    }
  };

  const handleMarkAsRead = async (notificationId) => {
    try {
      await notificationService.markAsRead(notificationId);
      setNotifications((prev) =>
        prev.map((notif) =>
          notif.id === notificationId ? { ...notif, is_read: true } : notif
        )
      );
      setUnreadCount((prev) => Math.max(0, prev - 1));
    } catch (error) {
      console.error('Failed to mark as read:', error);
    }
  };

  const handleMarkAllAsRead = async () => {
    try {
      await notificationService.markAllAsRead();
      setNotifications((prev) =>
        prev.map((notif) => ({ ...notif, is_read: true }))
      );
      setUnreadCount(0);
    } catch (error) {
      console.error('Failed to mark all as read:', error);
    }
  };

  const handleDelete = async (notificationId) => {
    try {
      await notificationService.deleteNotification(notificationId);
      setNotifications((prev) =>
        prev.filter((notif) => notif.id !== notificationId)
      );
    } catch (error) {
      console.error('Failed to delete notification:', error);
    }
  };

  const handleGenerateTest = async () => {
    setIsGenerating(true);
    try {
      await notificationService.generateTestNotifications();
      // Reload notifications to see the new ones
      await new Promise((resolve) => setTimeout(resolve, 500));
      loadNotifications();
      loadUnreadCount();
    } catch (error) {
      console.error('Failed to generate test notifications:', error);
    } finally {
      setIsGenerating(false);
    }
  };

  const getNotificationIcon = (type) => {
    switch (type) {
      case 'booking_confirmed':
        return '✓';
      case 'event_cancelled':
        return '✕';
      case 'event_created':
        return '★';
      case 'event_reminder':
        return '📅';
      case 'seat_availability':
        return '🎉';
      case 'payment_received':
        return '💳';
      case 'event_started':
        return '⏰';
      default:
        return 'ℹ';
    }
  };

  return (
    <div className="notification-center position-relative">
      <button
        className="btn btn-link position-relative"
        onClick={() => setShowDropdown(!showDropdown)}
        title="Notifications"
      >
        🔔
        {unreadCount > 0 && (
          <span className="badge bg-danger position-absolute top-0 start-100 translate-middle">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {showDropdown && (
        <div className="notification-dropdown dropdown-menu show position-absolute end-0" style={{ minWidth: '350px', maxHeight: '500px', overflowY: 'auto' }}>
          <div className="dropdown-header d-flex justify-content-between align-items-center">
            <h6>Notifications</h6>
            <div className="d-flex gap-1">
              {unreadCount > 0 && (
                <button
                  className="btn btn-sm btn-link"
                  onClick={handleMarkAllAsRead}
                >
                  Mark all read
                </button>
              )}
              <button
                className="btn btn-sm btn-outline-primary"
                onClick={handleGenerateTest}
                disabled={isGenerating}
                title="Generate test notifications"
              >
                {isGenerating ? 'Generating...' : '+ Test'}
              </button>
            </div>
          </div>

          {isLoading ? (
            <div className="dropdown-item text-center text-muted">
              Loading...
            </div>
          ) : notifications.length === 0 ? (
            <div className="dropdown-item text-center text-muted">
              No notifications
            </div>
          ) : (
            notifications.map((notif) => (
              <div
                key={notif.id}
                className={`dropdown-item ${notif.is_read ? 'text-muted' : 'bg-light'}`}
              >
                <div className="d-flex justify-content-between align-items-start">
                  <div className="flex-grow-1">
                    <div className="d-flex align-items-center gap-2">
                      <span>{getNotificationIcon(notif.type)}</span>
                      <strong>{notif.title}</strong>
                    </div>
                    <p className="small mb-1">{notif.message}</p>
                    <small className="text-muted">
                      {new Date(notif.created_at).toLocaleDateString()}
                    </small>
                  </div>
                  <div className="d-flex gap-1">
                    {!notif.is_read && (
                      <button
                        className="btn btn-sm btn-outline-primary"
                        onClick={() => handleMarkAsRead(notif.id)}
                      >
                        Read
                      </button>
                    )}
                    <button
                      className="btn btn-sm btn-outline-danger"
                      onClick={() => handleDelete(notif.id)}
                    >
                      ✕
                    </button>
                  </div>
                </div>
                <hr className="my-2" />
              </div>
            ))
          )}

          <div className="dropdown-divider"></div>
          <a href="/notifications" className="dropdown-item text-center text-primary">
            View all notifications
          </a>
        </div>
      )}
    </div>
  );
};

export default NotificationCenter;
