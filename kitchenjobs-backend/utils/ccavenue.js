import crypto from "crypto";
import qs from "qs";
import ApiError from "./ApiError.js";

const IV = Buffer.from([
  0x00, 0x01, 0x02, 0x03, 0x04, 0x05, 0x06, 0x07,
  0x08, 0x09, 0x0a, 0x0b, 0x0c, 0x0d, 0x0e, 0x0f,
]);

const requireWorkingKey = (workingKey) => {
  const value = String(workingKey || "").trim();
  if (!value) {
    throw new ApiError(
      503,
      "Payment checkout is being configured. Please try again later."
    );
  }
  return value;
};

const getWorkingKeyBuffer = (workingKey) =>
  crypto
    .createHash("md5")
    .update(requireWorkingKey(workingKey), "utf8")
    .digest();

const CCAVENUE_TEST_URL =
  "https://test.ccavenue.com/transaction/transaction.do?command=initiateTransaction";
const CCAVENUE_LIVE_URL =
  "https://secure.ccavenue.com/transaction/transaction.do?command=initiateTransaction";

export const getCcavenueConfig = () => {
  const merchantId = process.env.CCAVENUE_MERCHANT_ID;
  const accessCode = process.env.CCAVENUE_ACCESS_CODE;
  const workingKey = process.env.CCAVENUE_WORKING_KEY;
  const configuredMode = String(process.env.CCAVENUE_MODE || "test")
    .trim()
    .toLowerCase();
  const mode = configuredMode === "production" ? "live" : configuredMode;

  if (!merchantId || !accessCode || !workingKey) {
    throw new ApiError(
      503,
      "Payment checkout is being configured. Please try again later."
    );
  }

  if (!["test", "live"].includes(mode)) {
    throw new ApiError(503, "Payment checkout has an invalid configuration.");
  }

  const paymentUrl =
    process.env.CCAVENUE_PAYMENT_URL ||
    (mode === "live" ? CCAVENUE_LIVE_URL : CCAVENUE_TEST_URL);
  let parsedPaymentUrl;
  try {
    parsedPaymentUrl = new URL(paymentUrl);
  } catch {
    throw new ApiError(503, "Payment checkout has an invalid configuration.");
  }

  const expectedHost = mode === "live" ? "secure.ccavenue.com" : "test.ccavenue.com";
  if (
    parsedPaymentUrl.protocol !== "https:" ||
    parsedPaymentUrl.hostname !== expectedHost
  ) {
    throw new ApiError(503, "Payment checkout has an invalid configuration.");
  }

  return {
    merchantId: String(merchantId).trim(),
    accessCode: String(accessCode).trim(),
    workingKey: String(workingKey).trim(),
    paymentUrl,
    mode,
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
  const encrypted = String(encryptedResponse || "").trim();
  if (!encrypted) {
    throw new ApiError(400, "CCAvenue response is missing.");
  }

  if (!/^[a-f\d]+$/i.test(encrypted) || encrypted.length % 2 !== 0) {
    throw new ApiError(400, "CCAvenue response could not be verified.");
  }

  try {
    const decipher = crypto.createDecipheriv(
      "aes-128-cbc",
      getWorkingKeyBuffer(workingKey),
      IV
    );
    const decrypted = `${decipher.update(
      encrypted,
      "hex",
      "utf8"
    )}${decipher.final("utf8")}`;

    return qs.parse(decrypted);
  } catch {
    throw new ApiError(400, "CCAvenue response could not be verified.");
  }
};

const decryptCcavenueText = (encryptedResponse, workingKey) => {
  const encrypted = String(encryptedResponse || "").trim();
  if (!/^[a-f\d]+$/i.test(encrypted) || encrypted.length % 2 !== 0) {
    throw new ApiError(400, "CCAvenue API response could not be verified.");
  }
  try {
    const decipher = crypto.createDecipheriv(
      "aes-128-cbc",
      getWorkingKeyBuffer(workingKey),
      IV
    );
    return `${decipher.update(encrypted, "hex", "utf8")}${decipher.final("utf8")}`;
  } catch {
    throw new ApiError(400, "CCAvenue API response could not be verified.");
  }
};

const getCcavenueApiUrl = (config) => {
  const configured = process.env.CCAVENUE_API_URL;
  const value = configured || `${new URL(config.paymentUrl).origin}/transaction/transaction.do`;
  let url;
  try {
    url = new URL(value);
  } catch {
    throw new ApiError(503, "CCAvenue API has an invalid configuration.");
  }
  const expectedHost = config.mode === "live" ? "secure.ccavenue.com" : "test.ccavenue.com";
  if (url.protocol !== "https:" || url.hostname !== expectedHost) {
    throw new ApiError(503, "CCAvenue API has an invalid configuration.");
  }
  return url.toString();
};

export const getCcavenueOrderStatus = async ({ orderId, referenceNumber }) => {
  const config = getCcavenueConfig();
  const request = {};
  if (referenceNumber) request.reference_no = String(referenceNumber).trim();
  if (orderId) request.order_no = String(orderId).trim();
  if (!request.reference_no && !request.order_no) {
    throw new ApiError(400, "CCAvenue order reference is required.");
  }

  const body = new URLSearchParams({
    enc_request: encryptCcavenueRequest(JSON.stringify(request), config.workingKey),
    access_code: config.accessCode,
    command: "orderStatusTracker",
    request_type: "JSON",
    response_type: "JSON",
    version: "1.1",
  });
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12000);
  let response;
  try {
    response = await fetch(getCcavenueApiUrl(config), {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body,
      signal: controller.signal,
    });
  } catch {
    throw new ApiError(502, "Payment status could not be checked right now.");
  } finally {
    clearTimeout(timer);
  }

  if (!response.ok) throw new ApiError(502, "Payment status could not be checked right now.");
  const outer = qs.parse(await response.text());
  if (String(outer.status) === "1") {
    throw new ApiError(502, sanitizeCcavenueApiError(outer.enc_response));
  }
  const decrypted = decryptCcavenueText(outer.enc_response, config.workingKey);
  try {
    return JSON.parse(decrypted);
  } catch {
    throw new ApiError(502, "CCAvenue returned an unreadable payment status.");
  }
};

const sanitizeCcavenueApiError = (value) => {
  const message = String(value || "Payment status request failed.")
    .replace(/[<>]/g, "")
    .trim()
    .slice(0, 240);
  return message || "Payment status request failed.";
};
