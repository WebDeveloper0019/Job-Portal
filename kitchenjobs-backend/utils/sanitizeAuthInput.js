import validator from "validator";

const PUBLIC_ROLES = ["candidate", "recruiter"];
export const NAME_REGEX = /^[A-Za-z][A-Za-z\s.'-]{1,79}$/;
export const EMAIL_REGEX = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;
export const INDIAN_PHONE_REGEX = /^[6-9]\d{9}$/;
export const OTP_REGEX = /^\d{6}$/;
export const PASSWORD_REGEX =
  /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9\s]).{8,72}$/;

export const sanitizeName = (value = "") =>
  validator.escape(String(value).trim().replace(/\s+/g, " ")).slice(0, 80);

export const sanitizeCompanyName = (value = "") =>
  validator.escape(String(value).trim().replace(/\s+/g, " ")).slice(0, 160);

export const sanitizeEmail = (value = "") => {
  const normalized = validator.normalizeEmail(String(value).trim(), {
    gmail_remove_dots: false,
    gmail_remove_subaddress: false,
    outlookdotcom_remove_subaddress: false,
    yahoo_remove_subaddress: false,
    icloud_remove_subaddress: false,
  });

  return normalized?.toLowerCase() || "";
};

export const sanitizePhone = (value = "") =>
  String(value).replace(/\D/g, "").slice(-10);

export const sanitizeOtp = (value = "") =>
  String(value).replace(/\D/g, "").slice(0, 8);

export const sanitizeRole = (value = "") => {
  const role = String(value).trim().toLowerCase();
  return PUBLIC_ROLES.includes(role) ? role : "";
};

export const isStrongEnoughPassword = (password = "") =>
  typeof password === "string" && PASSWORD_REGEX.test(password);

export const isValidName = (name = "") => NAME_REGEX.test(name);
export const isValidEmail = (email = "") => EMAIL_REGEX.test(email);
export const isValidIndianPhone = (phone = "") => INDIAN_PHONE_REGEX.test(phone);
export const isValidOtp = (otp = "") => OTP_REGEX.test(otp);

export const sanitizeRegistrationInput = (body = {}) => ({
  name: sanitizeName(body.name),
  companyName: sanitizeCompanyName(body.companyName),
  email: sanitizeEmail(body.email),
  phone: sanitizePhone(body.phone),
  password: typeof body.password === "string" ? body.password : "",
  role: sanitizeRole(body.role),
});

export const sanitizeLoginInput = (body = {}) => ({
  email: sanitizeEmail(body.email),
  password: typeof body.password === "string" ? body.password : "",
  role: sanitizeRole(body.role),
});

export const sanitizeOtpInput = (body = {}) => ({
  phone: sanitizePhone(body.phone),
  otp: sanitizeOtp(body.otp),
});
