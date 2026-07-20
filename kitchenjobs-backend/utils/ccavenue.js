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
const CCAVENUE_AES256_TEST_URL =
  "https://test.ccavenue.com/gTransaction.do?command=initiateTransaction";
const CCAVENUE_AES256_LIVE_URL =
  "https://secure.ccavenue.com/gTransaction.do?command=initiateTransaction";
const CCAVENUE_API_TEST_URL =
  "https://apitest.ccavenue.com/apis/servlet/DoWebTrans";
const CCAVENUE_API_LIVE_URL =
  "https://api.ccavenue.com/apis/servlet/DoWebTrans";

export const getCcavenueConfig = () => {
  const merchantId = process.env.CCAVENUE_MERCHANT_ID;
  const accessCode = process.env.CCAVENUE_ACCESS_CODE;
  const workingKey =
    process.env.CCAVENUE_ENCRYPTION_KEY || process.env.CCAVENUE_WORKING_KEY;
  const encryptionVersion = String(
    process.env.CCAVENUE_ENCRYPTION_VERSION || ""
  ).trim().toLowerCase().replace(/[-_]/g, "");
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

  if (!/^\d+$/.test(String(merchantId).trim())) {
    throw new ApiError(
      503,
      "CCAvenue Merchant ID is invalid. Copy the numeric Merchant ID from M.A.R.S API Keys."
    );
  }

  if (!/^[A-Za-z0-9]+$/.test(String(accessCode).trim())) {
    throw new ApiError(
      503,
      "CCAvenue Access Code is invalid. Copy it from the same M.A.R.S API Keys entry."
    );
  }

  if (Buffer.byteLength(String(workingKey).trim()) !== 32) {
    throw new ApiError(503, "CCAvenue requires a 32-byte encryption key.");
  }

  if (!["aes128", "aes256"].includes(encryptionVersion)) {
    throw new ApiError(503, "Payment checkout has an invalid encryption configuration.");
  }

  const paymentUrl =
    process.env.CCAVENUE_PAYMENT_URL ||
    (encryptionVersion === "aes256"
      ? (mode === "live" ? CCAVENUE_AES256_LIVE_URL : CCAVENUE_AES256_TEST_URL)
      : (mode === "live" ? CCAVENUE_LIVE_URL : CCAVENUE_TEST_URL));
  let parsedPaymentUrl;
  try {
    parsedPaymentUrl = new URL(paymentUrl);
  } catch {
    throw new ApiError(503, "Payment checkout has an invalid configuration.");
  }

  const expectedHost = mode === "live" ? "secure.ccavenue.com" : "test.ccavenue.com";
  const expectedPath = encryptionVersion === "aes256"
    ? "/gTransaction.do"
    : "/transaction/transaction.do";
  if (
    parsedPaymentUrl.protocol !== "https:" ||
    parsedPaymentUrl.hostname !== expectedHost ||
    parsedPaymentUrl.pathname !== expectedPath ||
    parsedPaymentUrl.searchParams.get("command") !== "initiateTransaction"
  ) {
    throw new ApiError(503, "Payment checkout has an invalid configuration.");
  }

  return {
    merchantId: String(merchantId).trim(),
    accessCode: String(accessCode).trim(),
    workingKey: String(workingKey).trim(),
    paymentUrl,
    mode,
    encryptionVersion,
  };
};

const requiredCheckoutFields = [
  "tid",
  "merchant_id",
  "order_id",
  "currency",
  "amount",
  "redirect_url",
  "cancel_url",
  "language",
];

export const validateCcavenueCheckoutPayload = (payload = {}) => {
  for (const field of requiredCheckoutFields) {
    if (!String(payload[field] || "").trim()) {
      throw new ApiError(503, `CCAvenue checkout field ${field} is missing.`);
    }
  }

  if (!/^\d{1,17}$/.test(String(payload.tid))) {
    throw new ApiError(503, "CCAvenue transaction identifier is invalid.");
  }
  if (!/^\d+$/.test(String(payload.merchant_id))) {
    throw new ApiError(503, "CCAvenue merchant identifier is invalid.");
  }
  if (!/^[A-Za-z0-9/_-]{1,40}$/.test(String(payload.order_id))) {
    throw new ApiError(503, "CCAvenue order identifier is invalid.");
  }
  if (!/^[A-Za-z]{3}$/.test(String(payload.currency))) {
    throw new ApiError(503, "CCAvenue payment currency is invalid.");
  }
  if (!/^\d{1,12}(?:\.\d{1,2})?$/.test(String(payload.amount)) || Number(payload.amount) <= 0) {
    throw new ApiError(503, "CCAvenue payment amount is invalid.");
  }

  for (const field of ["redirect_url", "cancel_url"]) {
    const value = String(payload[field]);
    if (value.length > 100) {
      throw new ApiError(503, `CCAvenue ${field} exceeds the gateway limit.`);
    }
    try {
      const url = new URL(value);
      if (!["http:", "https:"].includes(url.protocol)) throw new Error("invalid protocol");
    } catch {
      throw new ApiError(503, `CCAvenue ${field} is invalid.`);
    }
  }

  for (const field of ["merchant_param1", "merchant_param2", "merchant_param3", "merchant_param4", "merchant_param5"]) {
    if (payload[field] != null && String(payload[field]).length > 100) {
      throw new ApiError(503, `CCAvenue ${field} exceeds the gateway limit.`);
    }
  }

  return payload;
};

export const encryptCcavenueRequest = (payload, workingKey, encryptionVersion = "aes128") => {
  const merchantData =
    typeof payload === "string"
      ? payload
      : qs.stringify(payload, { arrayFormat: "repeat", format: "RFC3986" });

  if (encryptionVersion === "aes256") {
    const iv = crypto.randomBytes(12);
    const cipher = crypto.createCipheriv(
      "aes-256-gcm",
      Buffer.from(requireWorkingKey(workingKey), "utf8"),
      iv
    );
    const encrypted = Buffer.concat([
      cipher.update(merchantData, "utf8"),
      cipher.final(),
    ]);
    return `${iv.toString("hex")}${encrypted.toString("hex")}${cipher.getAuthTag().toString("hex")}`;
  }

  const cipher = crypto.createCipheriv("aes-128-cbc", getWorkingKeyBuffer(workingKey), IV);

  return `${cipher.update(merchantData, "utf8", "hex")}${cipher.final("hex")}`;
};

export const decryptCcavenueResponse = (encryptedResponse, workingKey, encryptionVersion = "aes128") => {
  const encrypted = String(encryptedResponse || "").trim();
  if (!encrypted) {
    throw new ApiError(400, "CCAvenue response is missing.");
  }

  if (!/^[a-f\d]+$/i.test(encrypted) || encrypted.length % 2 !== 0) {
    throw new ApiError(400, "CCAvenue response could not be verified.");
  }

  try {
    if (encryptionVersion === "aes256") {
      const buffer = Buffer.from(encrypted, "hex");
      if (buffer.length < 29) throw new Error("Invalid encrypted response");
      const decipher = crypto.createDecipheriv(
        "aes-256-gcm",
        Buffer.from(requireWorkingKey(workingKey), "utf8"),
        buffer.subarray(0, 12)
      );
      decipher.setAuthTag(buffer.subarray(buffer.length - 16));
      const decrypted = Buffer.concat([
        decipher.update(buffer.subarray(12, buffer.length - 16)),
        decipher.final(),
      ]).toString("utf8");
      return qs.parse(decrypted);
    }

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

const decryptCcavenueText = (encryptedResponse, workingKey, encryptionVersion = "aes128") => {
  const encrypted = String(encryptedResponse || "").trim();
  if (!/^[a-f\d]+$/i.test(encrypted) || encrypted.length % 2 !== 0) {
    throw new ApiError(400, "CCAvenue API response could not be verified.");
  }
  try {
    if (encryptionVersion === "aes256") {
      const buffer = Buffer.from(encrypted, "hex");
      if (buffer.length < 29) throw new Error("Invalid encrypted response");
      const decipher = crypto.createDecipheriv(
        "aes-256-gcm",
        Buffer.from(requireWorkingKey(workingKey), "utf8"),
        buffer.subarray(0, 12)
      );
      decipher.setAuthTag(buffer.subarray(buffer.length - 16));
      return Buffer.concat([
        decipher.update(buffer.subarray(12, buffer.length - 16)),
        decipher.final(),
      ]).toString("utf8");
    }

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

export const getCcavenueApiUrl = (config) => {
  const configured = process.env.CCAVENUE_API_URL;
  const value = configured || (config.mode === "live" ? CCAVENUE_API_LIVE_URL : CCAVENUE_API_TEST_URL);
  let url;
  try {
    url = new URL(value);
  } catch {
    throw new ApiError(503, "CCAvenue API has an invalid configuration.");
  }
  const expectedHost = config.mode === "live" ? "api.ccavenue.com" : "apitest.ccavenue.com";
  if (
    url.protocol !== "https:" ||
    url.hostname !== expectedHost ||
    url.pathname !== "/apis/servlet/DoWebTrans" ||
    url.username ||
    url.password ||
    url.search ||
    url.hash
  ) {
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
    enc_request: encryptCcavenueRequest(
      JSON.stringify(request),
      config.workingKey,
      config.encryptionVersion
    ),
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
  const responseText = await response.text();
  if (
    !responseText ||
    responseText.length > 1_000_000 ||
    /^\s*</.test(responseText)
  ) {
    throw new ApiError(502, "CCAvenue returned an unreadable payment status.");
  }
  const outer = qs.parse(responseText);
  if (
    !["0", "1"].includes(String(outer.status)) ||
    typeof outer.enc_response !== "string" ||
    !outer.enc_response.trim()
  ) {
    throw new ApiError(502, "CCAvenue returned an unreadable payment status.");
  }
  if (String(outer.status) === "1") {
    throw new ApiError(502, sanitizeCcavenueApiError(outer.enc_response));
  }
  const decrypted = decryptCcavenueText(
    outer.enc_response,
    config.workingKey,
    config.encryptionVersion
  );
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
