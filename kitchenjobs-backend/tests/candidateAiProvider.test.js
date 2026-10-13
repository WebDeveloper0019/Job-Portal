import test from "node:test";
import assert from "node:assert/strict";
import axios from "axios";
import {
  CANDIDATE_AI_SCHEMAS,
  generateCandidateAiJson,
  redactCandidateAiData,
  redactCandidateAiText,
} from "../utils/candidateAiProvider.js";

const withProviderEnvironment = async (run) => {
  const previous = {
    apiKey: process.env.GEMINI_API_KEY,
    candidateModel: process.env.GEMINI_CANDIDATE_MODEL,
    legacyModel: process.env.GEMINI_RESUME_MODEL,
  };
  process.env.GEMINI_API_KEY = "test-api-key-not-sent-in-the-url";
  delete process.env.GEMINI_CANDIDATE_MODEL;
  delete process.env.GEMINI_RESUME_MODEL;
  try {
    await run();
  } finally {
    if (previous.apiKey === undefined) delete process.env.GEMINI_API_KEY;
    else process.env.GEMINI_API_KEY = previous.apiKey;
    if (previous.candidateModel === undefined) {
      delete process.env.GEMINI_CANDIDATE_MODEL;
    } else {
      process.env.GEMINI_CANDIDATE_MODEL = previous.candidateModel;
    }
    if (previous.legacyModel === undefined) {
      delete process.env.GEMINI_RESUME_MODEL;
    } else {
      process.env.GEMINI_RESUME_MODEL = previous.legacyModel;
    }
  }
};

test("candidate AI uses a current model, schema, system instruction, and header key", async () => {
  await withProviderEnvironment(async () => {
    const originalPost = axios.post;
    let captured;
    axios.post = async (url, body, options) => {
      captured = { url, body, options };
      return {
        data: {
          candidates: [
            {
              finishReason: "STOP",
              content: {
                parts: [{ text: '{"subject":"Chef role","letter":"A truthful letter"}' }],
              },
            },
          ],
        },
      };
    };
    try {
      const result = await generateCandidateAiJson({
        prompt: "Write a cover letter for jane@example.com or +91 98765 43210",
        responseSchema: CANDIDATE_AI_SCHEMAS.coverLetter,
      });
      assert.equal(result.subject, "Chef role");
      assert.match(captured.url, /models\/gemini-3\.5-flash:generateContent$/);
      assert.doesNotMatch(captured.url, /key=/i);
      assert.equal(
        captured.options.headers["x-goog-api-key"],
        "test-api-key-not-sent-in-the-url"
      );
      assert.equal(captured.body.store, false);
      assert.doesNotMatch(
        captured.body.contents[0].parts[0].text,
        /jane@example\.com|98765 43210/
      );
      assert.equal(
        captured.body.generationConfig.responseMimeType,
        "application/json"
      );
      assert.deepEqual(
        captured.body.generationConfig.responseSchema,
        CANDIDATE_AI_SCHEMAS.coverLetter
      );
      assert.match(
        captured.body.systemInstruction.parts[0].text,
        /untrusted facts/
      );
    } finally {
      axios.post = originalPost;
    }
  });
});

test("candidate AI maps safety blocks without exposing provider internals", async () => {
  await withProviderEnvironment(async () => {
    const originalPost = axios.post;
    axios.post = async () => ({
      data: {
        promptFeedback: { blockReason: "SAFETY" },
        candidates: [],
      },
    });
    try {
      await assert.rejects(
        generateCandidateAiJson({
          prompt: "unsafe input",
          responseSchema: CANDIDATE_AI_SCHEMAS.coverLetter,
        }),
        (error) =>
          error.statusCode === 422 &&
          error.code === "CANDIDATE_AI_CONTENT_BLOCKED" &&
          !String(error.message).includes("SAFETY")
      );
    } finally {
      axios.post = originalPost;
    }
  });
});

test("candidate AI maps provider throttling to a retryable service error", async () => {
  await withProviderEnvironment(async () => {
    const originalPost = axios.post;
    axios.post = async () => {
      const error = new Error("provider details");
      error.response = { status: 429, data: { error: "secret diagnostics" } };
      throw error;
    };
    try {
      await assert.rejects(
        generateCandidateAiJson({
          prompt: "cover letter",
          responseSchema: CANDIDATE_AI_SCHEMAS.coverLetter,
        }),
        (error) =>
          error.statusCode === 503 &&
          error.code === "CANDIDATE_AI_BUSY" &&
          error.retryAfter === 30 &&
          !String(error.message).includes("secret diagnostics")
      );
    } finally {
      axios.post = originalPost;
    }
  });
});

test("candidate AI recursively redacts provider-bound personal identifiers", () => {
  const redacted = redactCandidateAiData({
    summary: "Email chef@example.com or call 9876543210",
    experience: [
      { description: "PAN ABCDE1234F and Aadhaar 1234 5678 9012" },
    ],
  });
  assert.doesNotMatch(JSON.stringify(redacted), /chef@example\.com|9876543210|ABCDE1234F|1234 5678 9012/);
  assert.match(redactCandidateAiText("https://example.com/profile"), /redacted link/);
});

test("candidate AI rejects JSON that does not satisfy the local output schema", async () => {
  await withProviderEnvironment(async () => {
    const originalPost = axios.post;
    axios.post = async () => ({
      data: {
        candidates: [
          {
            finishReason: "STOP",
            content: { parts: [{ text: '{"subject":42,"letter":"text"}' }] },
          },
        ],
      },
    });
    try {
      await assert.rejects(
        generateCandidateAiJson({
          prompt: "cover letter",
          responseSchema: CANDIDATE_AI_SCHEMAS.coverLetter,
        }),
        (error) => error.code === "CANDIDATE_AI_INVALID_RESPONSE"
      );
    } finally {
      axios.post = originalPost;
    }
  });
});

test("candidate AI treats token-truncated structured output as incomplete", async () => {
  await withProviderEnvironment(async () => {
    const originalPost = axios.post;
    axios.post = async () => ({
      data: {
        candidates: [
          {
            finishReason: "MAX_TOKENS",
            content: { parts: [{ text: '{"subject":"Chef","letter":"Draft"}' }] },
          },
        ],
      },
    });
    try {
      await assert.rejects(
        generateCandidateAiJson({
          prompt: "cover letter",
          responseSchema: CANDIDATE_AI_SCHEMAS.coverLetter,
        }),
        (error) => error.code === "CANDIDATE_AI_INVALID_RESPONSE"
      );
    } finally {
      axios.post = originalPost;
    }
  });
});

test("candidate AI identifies depleted provider credits without exposing billing details", async () => {
  await withProviderEnvironment(async () => {
    const originalPost = axios.post;
    const originalError = console.error;
    const logs = [];
    console.error = (entry) => logs.push(String(entry));
    axios.post = async () => {
      const error = new Error("provider details");
      error.response = {
        status: 429,
        data: {
          error: {
            status: "RESOURCE_EXHAUSTED",
            message: "Your prepayment credits are depleted. private provider detail",
          },
        },
      };
      throw error;
    };
    try {
      await assert.rejects(
        generateCandidateAiJson({
          prompt: "cover letter",
          responseSchema: CANDIDATE_AI_SCHEMAS.coverLetter,
        }),
        (error) =>
          error.code === "CANDIDATE_AI_BILLING_UNAVAILABLE" &&
          !String(error.message).includes("prepayment")
      );
      assert.ok(logs.some((entry) => entry.includes('"category":"billing_depleted"')));
      assert.ok(logs.every((entry) => !entry.includes("private provider detail")));
    } finally {
      axios.post = originalPost;
      console.error = originalError;
    }
  });
});

test("candidate AI treats provider HTTP 402 as unavailable billing", async () => {
  await withProviderEnvironment(async () => {
    const originalPost = axios.post;
    const originalError = console.error;
    console.error = () => {};
    axios.post = async () => {
      const error = new Error("provider details");
      error.response = {
        status: 402,
        data: { error: { status: "RESOURCE_EXHAUSTED", message: "quota unavailable" } },
      };
      throw error;
    };
    try {
      await assert.rejects(
        generateCandidateAiJson({
          prompt: "cover letter",
          responseSchema: CANDIDATE_AI_SCHEMAS.coverLetter,
        }),
        (error) => error.statusCode === 503 && error.code === "CANDIDATE_AI_BILLING_UNAVAILABLE"
      );
    } finally {
      axios.post = originalPost;
      console.error = originalError;
    }
  });
});
