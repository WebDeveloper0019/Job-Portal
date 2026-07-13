import axios from "axios";
import ApiError from "./ApiError.js";

const DEFAULT_API_URL = "https://gstverify.co.in/api/v1";
const GSTIN_PATTERN = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;

export const normalizeGstin = (value) =>
  String(value || "").replace(/\s+/g, "").trim().toUpperCase();

export const isValidGstinFormat = (value) =>
  GSTIN_PATTERN.test(normalizeGstin(value));

const getConfig = () => {
  const apiKey = process.env.GSTVERIFY_API_KEY?.trim();
  const apiUrl = String(process.env.GSTVERIFY_API_URL || DEFAULT_API_URL)
    .trim()
    .replace(/\/+$/, "");

  if (!apiKey) {
    throw new ApiError(503, "GST verification is not configured yet.", {
      code: "GSTVERIFY_NOT_CONFIGURED",
    });
  }

  return { apiKey, apiUrl };
};

const toProviderError = (error) => {
  if (error instanceof ApiError) return error;

  const status = Number(error?.response?.status || 0);
  const providerMessage =
    error?.response?.data?.message || error?.response?.data?.error;

  if (status === 401) {
    return new ApiError(503, "GST verification credentials are invalid.", {
      code: "GSTVERIFY_AUTH_FAILED",
    });
  }
  if (status === 402) {
    return new ApiError(503, "GST verification credits are exhausted.", {
      code: "GSTVERIFY_CREDITS_EXHAUSTED",
    });
  }
  if (status === 422) {
    return new ApiError(400, providerMessage || "Enter a valid GSTIN.", {
      code: "GSTIN_INVALID",
    });
  }
  if (status === 429) {
    return new ApiError(429, "Too many GST verification requests. Try again shortly.", {
      code: "GSTVERIFY_RATE_LIMITED",
    });
  }

  return new ApiError(502, "The live GST service is temporarily unavailable.", {
    code: "GSTVERIFY_UNAVAILABLE",
  });
};

export const verifyGstinLive = async (value) => {
  const gstin = normalizeGstin(value);

  if (!isValidGstinFormat(gstin)) {
    throw new ApiError(400, "Enter a valid 15-character GSTIN.", {
      code: "GSTIN_INVALID",
    });
  }

  const { apiKey, apiUrl } = getConfig();

  try {
    const response = await axios.get(
      `${apiUrl}/verify/${encodeURIComponent(gstin)}`,
      {
        headers: { "X-API-Key": apiKey },
        timeout: Number(process.env.GSTVERIFY_TIMEOUT_MS || 12000),
      }
    );
    const payload = response.data || {};
    const data = payload.data || {};

    if (!payload.success || !data.gstin || !data.legal_name) {
      throw new ApiError(404, "No registered business was found for this GSTIN.", {
        code: "GSTIN_NOT_FOUND",
      });
    }

    return {
      gstin: normalizeGstin(data.gstin),
      legalName: String(data.legal_name || "").trim(),
      tradeName: String(data.trade_name || "").trim(),
      status: String(data.status || "").trim(),
      constitution: String(data.constitution || "").trim(),
      taxpayerType: String(data.taxpayer_type || "").trim(),
      registrationDate: String(data.registration_date || "").trim(),
      state: String(data.state || "").trim(),
      pan: String(data.pan || "").trim().toUpperCase(),
      address: String(data.address || "").trim(),
      natureOfBusiness: Array.isArray(data.nature_of_business)
        ? data.nature_of_business.map((item) => String(item).trim()).filter(Boolean)
        : [],
      cached: Boolean(payload.cached),
      creditsRemaining: Number.isFinite(Number(payload.credits_remaining))
        ? Number(payload.credits_remaining)
        : null,
    };
  } catch (error) {
    throw toProviderError(error);
  }
};
