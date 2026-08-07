import { GoogleAuth } from "google-auth-library";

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
  return `${siteBase}/${section}/${job.slug}`;
};

export const notifyGoogleOpportunityIndex = async (
  job,
  type = "URL_UPDATED"
) => {
  const credentials = loadCredentials();
  const url = getPublicOpportunityUrl(job);
  if (!credentials || !url) return { configured: false, submitted: false };

  try {
    const auth = new GoogleAuth({ credentials, scopes: [INDEXING_SCOPE] });
    const client = await auth.getClient();
    await client.request({
      url: INDEXING_ENDPOINT,
      method: "POST",
      data: { url, type },
    });
    return { configured: true, submitted: true };
  } catch (error) {
    console.error(
      `[google-indexing] ${type} failed for ${url}:`,
      error?.message || error
    );
    return { configured: true, submitted: false };
  }
};
