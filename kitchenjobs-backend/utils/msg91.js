import axios from "axios";

const MSG91_BASE_URL = "https://control.msg91.com/api/v5/otp";

export const sendOtp = async (phone, otp) => {
  const response = await axios.get(MSG91_BASE_URL, {
    params: {
      template_id: process.env.MSG91_OTP_TEMPLATE_ID,
      mobile: `91${phone}`,
      authkey: process.env.MSG91_AUTH_KEY,
      otp,
      otp_expiry: process.env.MSG91_OTP_EXPIRY || 5,
    },
    timeout: 8000,
  });

  return response.data;
};
