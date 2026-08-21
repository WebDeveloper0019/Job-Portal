import test from "node:test";
import assert from "node:assert/strict";
import { translateOpportunityText } from "./opportunityTranslation.js";

test("translates listing metadata and locations into Hindi", () => {
  assert.equal(translateOpportunityText("New Delhi", "hi"), "नई दिल्ली");
  assert.equal(translateOpportunityText("Any Time", "hi"), "किसी भी समय");
  assert.equal(translateOpportunityText("Last 24 Hours", "hi"), "पिछले 24 घंटे");
  assert.equal(translateOpportunityText("Urgent Hiring", "hi"), "तत्काल भर्ती");
  assert.equal(translateOpportunityText("0-1 Years", "hi"), "0-1 वर्ष");
  assert.equal(translateOpportunityText("5+ Years", "hi"), "5+ वर्ष");
  assert.equal(translateOpportunityText("3 months ago", "hi"), "3 माह पहले");
});

test("translates candidate roles and complete mega-menu labels", () => {
  assert.equal(translateOpportunityText("Sous Chef", "hi"), "सहायक मुख्य शेफ");
  assert.equal(translateOpportunityText("Professional Chefs", "hi"), "पेशेवर शेफ");
  assert.equal(translateOpportunityText("Food Safety Intern", "hi"), "खाद्य सुरक्षा प्रशिक्षु");
});

test("preserves values when English or Hinglish is selected", () => {
  assert.equal(translateOpportunityText("Sous Chef", "en"), "Sous Chef");
  assert.equal(translateOpportunityText("Sous Chef", "hinglish"), "Sous Chef");
});
