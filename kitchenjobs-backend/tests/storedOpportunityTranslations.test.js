import test from "node:test";
import assert from "node:assert/strict";
import axios from "axios";
import OpportunityTranslation from "../models/OpportunityTranslation.js";
import { translateOpportunityContent, translateOpportunityCards, validateTranslatedFacts, restoreTranslatedProtectedFacts, usableStoredContent, getOpportunityContentHash, buildOpportunityTranslationSource } from "../utils/opportunityTranslator.js";

test("translation validation protects numbers, URLs, names, blank values and option ordering", () => {
  assert.equal(validateTranslatedFacts({ text: "ABC Hotel offers 25000. Visit https://example.com", options: ["Yes", "No"] }, { text: "ABC Hotel में 25000। देखें https://example.com", options: ["हाँ", "नहीं"] }, ["ABC Hotel"]), true);
  for (const text of ["वेतन 30000", "वेतन 25000 और 5000"]) assert.equal(validateTranslatedFacts({text:"Salary 25000"}, {text}), false);
  assert.equal(validateTranslatedFacts({text:"ABC Hotel"}, {text:"एबीसी होटल"}, ["ABC Hotel"]), false);
  assert.equal(validateTranslatedFacts({text:""}, {text:"Invented claim"}), false);
  assert.equal(validateTranslatedFacts({options:["Yes", "No"]}, {options:["हाँ"]}), false);
  assert.equal(validateTranslatedFacts({text:"Experience: 1-2 years; salary 25,000"}, {text:"अनुभव: 1–2 वर्ष; वेतन 25000"}), true);
  assert.equal(validateTranslatedFacts({text:"Room 12"}, {text:"कमरा १२"}), true);
});

test("translation restores canonical protected facts without accepting missing values", () => {
  const source = { title: "Commis Chef 2", description: "Pay 25,000. Apply at jobs@example.com" };
  const restored = restoreTranslatedProtectedFacts(source, {
    title: "कमिस शेफ 3",
    description: "वेतन 30,000। jobs@wrong.example पर आवेदन करें",
  });
  assert.deepEqual(restored, {
    title: "कमिस शेफ 2",
    description: "वेतन 25,000। jobs@example.com पर आवेदन करें",
  });
  assert.equal(validateTranslatedFacts(source, restored), true);
  assert.equal(restoreTranslatedProtectedFacts({ title: "Chef 2" }, { title: "शेफ" }).title, "शेफ");
  assert.equal(validateTranslatedFacts({ title: "Chef 2" }, { title: "शेफ" }), false);
});

test("failed regeneration retains the last usable content", () => {
  const content = { title: "रसोइया" };
  assert.equal(usableStoredContent({status:"failed", content}), content);
  assert.equal(usableStoredContent({status:"pending"}), null);
});

test("candidate reads use persisted content without contacting the AI provider", async (t) => {
  t.mock.method(axios, "post", () => { throw new Error("AI must never run in reads"); });
  const job = {_id:"job-id", title:"Cook", description:"Work"};
  const hash = getOpportunityContentHash(buildOpportunityTranslationSource(job));
  t.mock.method(OpportunityTranslation, "findOne", () => ({lean: async () => ({status:"reviewed",contentSourceHash:hash,content:{title:"रसोइया"}})}));
  const translated = await translateOpportunityContent(job, "hi");
  assert.equal(translated.title, "रसोइया");
  assert.equal(translated.translationStatus, "reviewed");
  assert.equal(axios.post.mock.calls.length, 0);
});

test("card translations cannot replace matching reasons with unrelated skills", async (t) => {
  t.mock.method(OpportunityTranslation, "find", () => ({lean:async () => [{job:"job-id",status:"generated",content:{title:"रसोइया",skills:["काटना"]}}]}));
  const [card] = await translateOpportunityCards([{id:"job-id",tags:["Near you"]}], "hi");
  assert.equal(card.title, "रसोइया");
  assert.equal(card.tags, undefined);
});
