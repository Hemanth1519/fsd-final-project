import api from "./api";

export const otpService = {
  generate: async (purpose = "payment") => {
    const response = await api.post("/otp/generate", { purpose });
    return response.data;
  },
  verify: async ({ otpCode, purpose = "payment" }) => {
    const response = await api.post("/otp/verify", { otpCode, purpose });
    return response.data;
  },
  resend: async (purpose = "payment") => {
    const response = await api.post("/otp/resend", { purpose });
    return response.data;
  }
};
