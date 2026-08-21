import test from "node:test";
import assert from "node:assert/strict";
import axios from "axios";
import { translateOpportunityContent } from "../utils/opportunityTranslator.js";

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
                hiringTimeline: "भर्तीकर्ता आमतौर पर 3-5 कार्य दिवसों में जवाब देता है।",
                screeningQuestions: [],
              }),
            }],
          },
        }],
      },
    };
  };

  try {
    const result = await translateOpportunityContent({
      _id: "translation-test-job",
      title: "Kitchen Helper",
      description: "Kitchen helper required.",
      responsibilities: ["Wash and cut vegetables."],
      requirements: ["Willing to learn"],
      benefits: ["Meals"],
      skills: ["Kitchen cleaning"],
      company: { name: "Khud Rang", description: "Khud Rang offers culinary experiences." },
    }, "hi");

    assert.equal(result.description, "रसोई सहायक की आवश्यकता है।");
    assert.equal(result.aboutCompany, "Khud Rang पाक-कला अनुभव प्रदान करता है।");
    assert.match(captured.url, /generateContent$/);
    assert.equal(captured.options.headers["x-goog-api-key"], "test-translation-key");
    assert.equal(captured.body.generationConfig.responseMimeType, "application/json");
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
    assert.equal(await translateOpportunityContent({ _id: "english-job" }, "en"), null);
  } finally {
    axios.post = originalPost;
  }
});
