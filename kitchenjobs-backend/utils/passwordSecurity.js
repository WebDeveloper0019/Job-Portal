import crypto from "crypto";
import bcrypt from "bcryptjs";

const getPasswordPepper = () => {
  const pepper = process.env.PASSWORD_PEPPER;
  if (!pepper || pepper.length < 32) {
    throw new Error(
      "PASSWORD_PEPPER must be configured with at least 32 characters."
    );
  }
  return pepper;
};

const pepperPassword = (password) =>
  crypto
    .createHmac("sha256", getPasswordPepper())
    .update(String(password))
    .digest("base64");

export const hashPassword = (password) =>
  bcrypt.hash(pepperPassword(password), 12);

export const verifyPassword = async (password, storedHash) => {
  if (await bcrypt.compare(pepperPassword(password), storedHash)) {
    return { valid: true, needsUpgrade: false };
  }

  // One-time compatibility for hashes created before PASSWORD_PEPPER existed.
  const validLegacyHash = await bcrypt.compare(password, storedHash);
  return {
    valid: validLegacyHash,
    needsUpgrade: validLegacyHash,
  };
};
