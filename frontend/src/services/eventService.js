import api from "./api";

export const eventService = {
  getEvents: async (params) => {
    const response = await api.get("/events", { params });
    return response.data;
  },
  getEvent: async (id) => {
    const response = await api.get(`/events/${id}`);
    return response.data;
  },
  createEvent: async (payload) => {
    const response = await api.post("/events", payload);
    return response.data;
  },
  updateEvent: async (id, payload) => {
    const response = await api.put(`/events/${id}`, payload);
    return response.data;
  },
  deleteEvent: async (id) => {
    const response = await api.delete(`/events/${id}`);
    return response.data;
  }
};
