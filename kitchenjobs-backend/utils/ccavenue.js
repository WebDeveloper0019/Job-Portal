import crypto from "crypto";
import qs from "qs";
import ApiError from "./ApiError.js";

const IV = Buffer.from([
  0x00, 0x01, 0x02, 0x03, 0x04, 0x05, 0x06, 0x07,
  0x08, 0x09, 0x0a, 0x0b, 0x0c, 0x0d, 0x0e, 0x0f,
]);

const getWorkingKeyBuffer = (workingKey) =>
  crypto.createHash("md5").update(String(workingKey || ""), "utf8").digest();

const CCAVENUE_TEST_URL =
  "https://test.ccavenue.com/transaction/transaction.do?command=initiateTransaction";
const CCAVENUE_LIVE_URL =
  "https://secure.ccavenue.com/transaction/transaction.do?command=initiateTransaction";

export const getCcavenueConfig = () => {
  const merchantId = process.env.CCAVENUE_MERCHANT_ID;
  const accessCode = process.env.CCAVENUE_ACCESS_CODE;
  const workingKey = process.env.CCAVENUE_WORKING_KEY;
  const mode = String(process.env.CCAVENUE_MODE || "test").trim().toLowerCase();

  if (!merchantId || !accessCode || !workingKey) {
    throw new ApiError(
      503,
      "CCAvenue payment checkout is not configured yet. Please contact support."
    );
  }

  return {
    merchantId,
    accessCode,
    workingKey,
    paymentUrl:
      process.env.CCAVENUE_PAYMENT_URL ||
      (mode === "live" ? CCAVENUE_LIVE_URL : CCAVENUE_TEST_URL),
    mode: mode === "live" ? "live" : "test",
  };
};

export const encryptCcavenueRequest = (payload, workingKey) => {
  const merchantData =
    typeof payload === "string"
      ? payload
      : qs.stringify(payload, { encode: false, arrayFormat: "repeat" });

  const cipher = crypto.createCipheriv(
    "aes-128-cbc",
    getWorkingKeyBuffer(workingKey),
    IV
  );

  return `${cipher.update(merchantData, "utf8", "hex")}${cipher.final("hex")}`;
};

export const decryptCcavenueResponse = (encryptedResponse, workingKey) => {
  if (!encryptedResponse) {
    throw new ApiError(400, "CCAvenue response is missing.");
  }

  try {
    const decipher = crypto.createDecipheriv(
      "aes-128-cbc",
      getWorkingKeyBuffer(workingKey),
      IV
    );
    const decrypted = `${decipher.update(
      String(encryptedResponse),
      "hex",
      "utf8"
    )}${decipher.final("utf8")}`;

    return qs.parse(decrypted);
  } catch {
    throw new ApiError(400, "CCAvenue response could not be verified.");
  }
};
