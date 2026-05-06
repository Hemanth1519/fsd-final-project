import axios from 'axios';
import { io } from 'socket.io-client';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000';

let socket = null;

export const notificationService = {
  // Initialize WebSocket connection
  initializeSocket: (userId) => {
    if (!socket) {
      socket = io(SOCKET_URL, {
        reconnection: true,
        reconnectionDelay: 1000,
        reconnectionDelayMax: 5000,
        reconnectionAttempts: 5
      });

      socket.on('connect', () => {
        console.log('Connected to WebSocket');
        if (userId) {
          socket.emit('join_notifications', userId);
        }
      });

      socket.on('disconnect', () => {
        console.log('Disconnected from WebSocket');
      });

      socket.on('error', (error) => {
        console.error('WebSocket error:', error);
      });
    }
    return socket;
  },

  // Disconnect WebSocket
  disconnectSocket: () => {
    if (socket) {
      socket.disconnect();
      socket = null;
    }
  },

  // Get socket instance
  getSocket: () => socket,

  // Subscribe to notifications
  onNotification: (callback) => {
    if (socket) {
      socket.on('notification', callback);
    }
  },

  // Subscribe to event created
  onEventCreated: (callback) => {
    if (socket) {
      socket.on('event_created', callback);
    }
  },

  // Unsubscribe from notifications
  offNotification: () => {
    if (socket) {
      socket.off('notification');
    }
  },

  // Fetch notifications
  getNotifications: async (page = 1, limit = 20) => {
    try {
      const response = await axios.get(`${API_BASE_URL}/notifications`, {
        params: { page, limit },
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || error;
    }
  },

  // Get unread count
  getUnreadCount: async () => {
    try {
      const response = await axios.get(`${API_BASE_URL}/notifications/unread-count`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      return response.data.data.unreadCount;
    } catch (error) {
      throw error.response?.data || error;
    }
  },

  // Mark notification as read
  markAsRead: async (notificationId) => {
    try {
      const response = await axios.put(
        `${API_BASE_URL}/notifications/${notificationId}/read`,
        {},
        {
          headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
        }
      );
      return response.data;
    } catch (error) {
      throw error.response?.data || error;
    }
  },

  // Mark all as read
  markAllAsRead: async () => {
    try {
      const response = await axios.put(
        `${API_BASE_URL}/notifications/read-all`,
        {},
        {
          headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
        }
      );
      return response.data;
    } catch (error) {
      throw error.response?.data || error;
    }
  },

  // Delete notification
  deleteNotification: async (notificationId) => {
    try {
      const response = await axios.delete(`${API_BASE_URL}/notifications/${notificationId}`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || error;
    }
  },

  // Generate test notifications (for testing)
  generateTestNotifications: async () => {
    try {
      const response = await axios.post(
        `${API_BASE_URL}/notifications/test/generate`,
        {},
        {
          headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
        }
      );
      return response.data;
    } catch (error) {
      throw error.response?.data || error;
    }
  }
};
