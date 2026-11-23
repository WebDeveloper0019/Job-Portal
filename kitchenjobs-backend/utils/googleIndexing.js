import { GoogleAuth } from "google-auth-library";
import GoogleIndexingSubmission from "../models/GoogleIndexingSubmission.js";

const INDEXING_SCOPE = "https://www.googleapis.com/auth/indexing";
const INDEXING_ENDPOINT =
  "https://indexing.googleapis.com/v3/urlNotifications:publish";

const loadCredentials = () => {
  if (process.env.GOOGLE_INDEXING_SERVICE_ACCOUNT_JSON) {
    try {
      return JSON.parse(process.env.GOOGLE_INDEXING_SERVICE_ACCOUNT_JSON);
    } catch {
      console.error("[google-indexing] GOOGLE_INDEXING_SERVICE_ACCOUNT_JSON is invalid JSON.");
      return null;
    }
  }

  if (
    process.env.GOOGLE_INDEXING_CLIENT_EMAIL &&
    process.env.GOOGLE_INDEXING_PRIVATE_KEY
  ) {
    return {
      client_email: process.env.GOOGLE_INDEXING_CLIENT_EMAIL,
      private_key: process.env.GOOGLE_INDEXING_PRIVATE_KEY.replace(/\\n/g, "\n"),
    };
  }

  return null;
};

export const getPublicOpportunityUrl = (job) => {
  if (!job?.slug) return "";
  const siteBase = String(
    process.env.PUBLIC_SITE_URL || process.env.CLIENT_URL || "https://kitchenjobs.in"
  ).replace(/\/$/, "");
  const section = job.jobType === "internship" ? "internships" : "jobs";
  const locale = String(process.env.PUBLIC_DEFAULT_LOCALE || "en")
    .trim()
    .toLowerCase()
    .replace(/[^a-z-]/g, "") || "en";
  return `${siteBase}/${locale}/${section}/${job.slug}`;
};

const recordSubmission = async ({ job, url, notificationType, status, configured, error }) => {
  try {
    await GoogleIndexingSubmission.create({
      opportunity: job?._id,
      publicId: job?.publicId,
      url,
      notificationType,
      status,
      configured,
      errorCode: error?.code ? String(error.code).slice(0, 120) : undefined,
      errorMessage: error?.message ? String(error.message).slice(0, 1000) : undefined,
      submittedAt: status === "submitted" ? new Date() : undefined,
    });
  } catch (auditError) {
    console.error("[google-indexing] Unable to record delivery audit:", auditError?.message || auditError);
  }
};

export const notifyGoogleOpportunityIndex = async (
  job,
  type = "URL_UPDATED"
) => {
  const credentials = loadCredentials();
  const url = getPublicOpportunityUrl(job);
  if (!credentials || !url) {
    if (url) await recordSubmission({ job, url, notificationType: type, status: "skipped", configured: false });
    return { configured: false, submitted: false, url };
  }

  try {
    const auth = new GoogleAuth({ credentials, scopes: [INDEXING_SCOPE] });
    const client = await auth.getClient();
    await client.request({
      url: INDEXING_ENDPOINT,
      method: "POST",
      data: { url, type },
    });
    await recordSubmission({ job, url, notificationType: type, status: "submitted", configured: true });
    return { configured: true, submitted: true, url };
  } catch (error) {
    console.error(
      `[google-indexing] ${type} failed for ${url}:`,
      error?.message || error
    );
    await recordSubmission({ job, url, notificationType: type, status: "failed", configured: true, error });
    return { configured: true, submitted: false, url };
  }
};
