import api from "./api";

export const bookingService = {
  createBooking: async (payload) => {
    const response = await api.post("/bookings", payload);
    return response.data;
  },
  myBookings: async () => {
    const response = await api.get("/bookings/me");
    return response.data;
  },
  cancelBooking: async (id) => {
    const response = await api.patch(`/bookings/${id}/cancel`);
    return response.data;
  },
  allBookings: async (params) => {
    const response = await api.get("/bookings", { params });
    return response.data;
  },
  exportCsv: async () => {
    const response = await api.get("/bookings/export.csv", { responseType: "blob" });
    return response.data;
  }
};
