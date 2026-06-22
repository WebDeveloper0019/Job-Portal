import axios from "axios";

const MSG91_BASE_URL = "https://control.msg91.com/api/v5/otp";

export const sendOtp = async (phone) => {
  const response = await axios.get(MSG91_BASE_URL, {
    params: {
      template_id: process.env.MSG91_OTP_TEMPLATE_ID,
      mobile: `91${phone}`,
      authkey: process.env.MSG91_AUTH_KEY,
      otp_expiry: process.env.MSG91_OTP_EXPIRY || 5,
    },
  });

  return response.data;
};

export const verifyOtp = async (phone, otp) => {
  const response = await axios.get(`${MSG91_BASE_URL}/verify`, {
    params: {
      mobile: `91${phone}`,
      otp,
      authkey: process.env.MSG91_AUTH_KEY,
    },
  });

  return response.data;
};