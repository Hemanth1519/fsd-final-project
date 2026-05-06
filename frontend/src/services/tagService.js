import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

export const tagService = {
  // Get all tags
  getAllTags: async () => {
    try {
      const response = await axios.get(`${API_BASE_URL}/tags`);
      return response.data.data;
    } catch (error) {
      throw error.response?.data || error;
    }
  },

  // Get events by tag
  getEventsByTag: async (tagId, page = 1, limit = 20) => {
    try {
      const response = await axios.get(`${API_BASE_URL}/tags/${tagId}/events`, {
        params: { page, limit }
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || error;
    }
  },

  // Create tag (admin only)
  createTag: async (name, color) => {
    try {
      const response = await axios.post(
        `${API_BASE_URL}/tags`,
        { name, color },
        {
          headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
        }
      );
      return response.data;
    } catch (error) {
      throw error.response?.data || error;
    }
  },

  // Update tag (admin only)
  updateTag: async (tagId, name, color) => {
    try {
      const response = await axios.put(
        `${API_BASE_URL}/tags/${tagId}`,
        { name, color },
        {
          headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
        }
      );
      return response.data;
    } catch (error) {
      throw error.response?.data || error;
    }
  },

  // Delete tag (admin only)
  deleteTag: async (tagId) => {
    try {
      const response = await axios.delete(`${API_BASE_URL}/tags/${tagId}`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || error;
    }
  }
};
