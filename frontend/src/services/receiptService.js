import api from "./api";

export const receiptService = {
  getReceiptData: async (bookingId) => {
    const response = await api.get(`/receipts/${bookingId}/data`);
    return response.data;
  },
  emailReceipt: async (bookingId) => {
    const response = await api.post(`/receipts/${bookingId}/generate`);
    return response.data;
  },
  downloadReceipt: async (bookingId) => {
    const response = await api.get(`/receipts/${bookingId}/download`, { responseType: "blob" });
    return response.data;
  }
};
