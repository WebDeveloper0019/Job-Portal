import test from "node:test";
import assert from "node:assert/strict";
import {
  generateCloudflareSupportReply,
  isCloudflareSupportAiConfigured,
} from "../utils/supportAiProvider.js";

const environmentKeys = [
  "SUPPORT_AI_PROVIDER",
  "CLOUDFLARE_AI_ACCOUNT_ID",
  "CLOUDFLARE_AI_API_TOKEN",
  "CLOUDFLARE_SUPPORT_AI_MODEL",
];

const withEnvironment = async (values, callback) => {
  const original = Object.fromEntries(environmentKeys.map((key) => [key, process.env[key]]));
  const originalFetch = global.fetch;
  Object.assign(process.env, values);
  try {
    return await callback();
  } finally {
    for (const [key, value] of Object.entries(original)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
    global.fetch = originalFetch;
  }
};

test("Cloudflare support AI uses its dedicated endpoint and validates structured replies", { concurrency: false }, async () => {
  await withEnvironment({
    SUPPORT_AI_PROVIDER: "cloudflare",
    CLOUDFLARE_AI_ACCOUNT_ID: "0123456789abcdef0123456789abcdef",
    CLOUDFLARE_AI_API_TOKEN: "support-ai-token-with-more-than-32-characters",
    CLOUDFLARE_SUPPORT_AI_MODEL: "@cf/meta/llama-3.1-8b-instruct",
  }, async () => {
    let captured;
    global.fetch = async (url, options) => {
      captured = { url, options };
      return {
        ok: true,
        json: async () => ({
          success: true,
          result: {
            response: JSON.stringify({
              answer: "Open My Applications to check the latest status.",
              action: "applications",
              suggestedReplies: ["What does shortlisted mean?"],
              citedSlugs: ["track-application"],
            }),
          },
        }),
      };
    };
    assert.equal(isCloudflareSupportAiConfigured(), true);
    const result = await generateCloudflareSupportReply({
      message: "Where is my application?",
      role: "candidate",
      intent: "application_status",
      articles: [{ slug: "track-application", title: "Track an application", summary: "Track it", content: "Open My Applications." }],
      guidedReply: { answer: "Open My Applications.", action: "applications" },
    });
    assert.match(captured.url, /api\.cloudflare\.com\/client\/v4\/accounts\/0123456789abcdef0123456789abcdef\/ai\/run\/@cf\/meta\/llama-3\.1-8b-instruct$/);
    assert.match(captured.options.headers.Authorization, /^Bearer /);
    const requestBody = JSON.parse(captured.options.body);
    assert.match(requestBody.messages[0].content, /actual goal/i);
    assert.match(requestBody.messages[0].content, /2 to 5 short numbered steps/i);
    assert.match(requestBody.messages[0].content, /exactly one simple clarification question/i);
    assert.match(requestBody.messages[0].content, /limited digital literacy/i);
    assert.match(requestBody.messages[0].content, /Do not behave like a navigation menu/i);
    assert.equal(result.action, "applications");
    assert.deepEqual(result.citedSlugs, ["track-application"]);
  });
});

test("support assistant stays local when Cloudflare is not selected", { concurrency: false }, async () => {
  await withEnvironment({ SUPPORT_AI_PROVIDER: "local" }, async () => {
    let called = false;
    global.fetch = async () => { called = true; };
    const result = await generateCloudflareSupportReply({ message: "hello" });
    assert.equal(result, null);
    assert.equal(called, false);
  });
});

