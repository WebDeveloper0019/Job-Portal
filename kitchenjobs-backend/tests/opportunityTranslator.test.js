import test from "node:test";
import assert from "node:assert/strict";
import axios from "axios";
import { generateOpportunityTranslation, isSupportedOpportunityLanguage } from "../utils/opportunityTranslator.js";

test("supports Hindi content and uses English as the fallback", () => {
  assert.equal(isSupportedOpportunityLanguage("hi"), true);
  assert.equal(isSupportedOpportunityLanguage("en"), false);
  assert.equal(isSupportedOpportunityLanguage("unsupported"), false);
});

test("translates public opportunity content to Hindi and preserves structured fields", async () => {
  const previousKey = process.env.GEMINI_API_KEY;
  const originalPost = axios.post;
  process.env.GEMINI_API_KEY = "test-translation-key";
  let captured;
  axios.post = async (url, body, options) => {
    captured = { url, body, options };
    return {
      data: {
        candidates: [{
          content: {
            parts: [{
              text: JSON.stringify({
                title: "रसोई सहायक",
                description: "रसोई सहायक की आवश्यकता है।",
                responsibilities: ["सब्जियां धोएं और काटें।"],
                requirements: ["सीखने की इच्छा"],
                benefits: ["भोजन"],
                skills: ["रसोई की सफाई"],
                learningOutcomes: [],
                aboutCompany: "Khud Rang पाक-कला अनुभव प्रदान करता है।",
                hiringTimeline: "KJPROTECTEDTOKENA दिनों में",
                screeningQuestions: [],
              }),
            }],
          },
        }],
      },
    };
  };

  try {
    const result = await generateOpportunityTranslation({
      _id: "translation-test-job",
      title: "Kitchen Helper",
      description: "Kitchen helper required.",
      responsibilities: ["Wash and cut vegetables."],
      requirements: ["Willing to learn"],
      benefits: ["Meals"],
      skills: ["Kitchen cleaning"],
      hiringTimeline: "2 days",
      company: { name: "Khud Rang", description: "Khud Rang offers culinary experiences." },
    }, "hi");

    assert.equal(result.description, "रसोई सहायक की आवश्यकता है।");
    assert.equal(result.aboutCompany, "Khud Rang पाक-कला अनुभव प्रदान करता है।");
    assert.match(captured.url, /generateContent$/);
    assert.equal(captured.options.headers["x-goog-api-key"], "test-translation-key");
    assert.equal(captured.body.generationConfig.responseMimeType, "application/json");
    assert.match(captured.body.contents[0].parts[0].text, /KJPROTECTEDTOKEN/);
  } finally {
    axios.post = originalPost;
    if (previousKey === undefined) delete process.env.GEMINI_API_KEY;
    else process.env.GEMINI_API_KEY = previousKey;
  }
});

test("does not call the provider for English content", async () => {
  const originalPost = axios.post;
  axios.post = async () => {
    throw new Error("provider should not be called");
  };
  try {
    assert.equal(await generateOpportunityTranslation({ _id: "english-job" }, "en"), null);
  } finally {
    axios.post = originalPost;
  }
});
