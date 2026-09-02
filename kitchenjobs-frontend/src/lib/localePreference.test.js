import test from "node:test";
import assert from "node:assert/strict";
import { resolvePreference } from "../i18n/resolvePreference.js";
import { mergeMessages } from "../i18n/mergeMessages.js";

test("locale preference priority is URL, explicit choice, account, cookie, English", () => {
  assert.equal(resolvePreference({route:"hi",explicit:"en",cookie:"en",account:"en"}), "hi");
  assert.equal(resolvePreference({explicit:"hi",cookie:"en",account:"en"}), "hi");
  assert.equal(resolvePreference({cookie:"hi",account:"en"}), "en");
  assert.equal(resolvePreference({cookie:"hi"}), "hi");
  assert.equal(resolvePreference({account:"hi"}), "hi");
  assert.equal(resolvePreference({cookie:"retired",account:"draft"}), "en");
  assert.equal(resolvePreference(), "en");
});

test("Hindi falls back to English per missing or empty leaf without replacing complete sections", () => {
  assert.deepEqual(mergeMessages({page:{title:"Title",help:"Help",nested:{submit:"Submit"}}}, {page:{title:"शीर्षक",help:""}}),
    {page:{title:"शीर्षक",help:"Help",nested:{submit:"Submit"}}});
});
