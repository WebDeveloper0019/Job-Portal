import test from "node:test";
import assert from "node:assert/strict";
import { buildCompanyTranslationSource, getCompanyContentHash, validateCompanyTranslation } from "../utils/companyTranslator.js";

test("company translation source separates the display name from public prose", () => {
  const source = buildCompanyTranslationSource({
    name: "Khud Rang",
    headline: "Culinary experiences",
    description: "A culinary conversation with India",
    industry: "Hospitality",
    benefits: ["Staff meals"],
    culture: ["Learn together"],
  });
  assert.deepEqual(Object.keys(source), ["displayName", "headline", "description", "industry", "benefits", "culture"]);
  assert.equal(source.displayName, "Khud Rang");
  assert.equal(getCompanyContentHash(source), getCompanyContentHash({ ...source }));
});

test("company translations preserve list shape and numbers while allowing native-script brand names", () => {
  const source = {
    displayName: "Khud Rang",
    headline: "Khud Rang culinary experiences",
    description: "Serving India since 2024",
    industry: "Hospitality",
    benefits: ["2 staff meals"],
    culture: [],
  };
  const translated = {
    displayName: "खुद रंग",
    headline: "Khud Rang पाक अनुभव",
    description: "2024 से भारत की सेवा",
    industry: "आतिथ्य",
    benefits: ["कर्मचारियों के लिए 2 भोजन"],
    culture: [],
  };
  assert.equal(validateCompanyTranslation(source, translated), true);
  assert.equal(validateCompanyTranslation(source, { ...translated, benefits: [] }), false);
  assert.equal(validateCompanyTranslation(source, { ...translated, headline: "पाक अनुभव" }), true);
});
