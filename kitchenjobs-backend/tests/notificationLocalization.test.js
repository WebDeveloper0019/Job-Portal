import test from "node:test";
import assert from "node:assert/strict";
import { localizeNotification } from "../utils/notificationLocalization.js";

const event = {
  title: "Application status updated", message: "Original saved snapshot", isRead: false,
  eventCode: "APPLICATION_STATUS_UPDATED", eventVersion: 1,
  eventData: { jobTitle: "Chef at ABC", status: "shortlisted" },
};

test("versioned notifications use the requested language without mutating saved snapshots", () => {
  const result = localizeNotification(event, "hi");
  assert.equal(result.contentLanguage, "hi");
  assert.equal(result.translationFallback, false);
  assert.match(result.message, /Chef at ABC/);
  assert.match(result.message, /[\u0900-\u097f]/);
  assert.equal(result.isRead, false);
  assert.equal(event.message, "Original saved snapshot");
});

test("unknown event versions and historical notifications retain their original content", () => {
  for (const input of [{...event, eventVersion: 99}, { title: "Old title", message: "Old message" }, {...event, eventData:{}}]) {
    const result = localizeNotification(input, "hi");
    assert.equal(result.title, input.title);
    assert.equal(result.message, input.message);
    assert.equal(result.translationFallback, true);
  }
});

test("unsupported preferences safely fall back to English", () => {
  const result = localizeNotification(event, "retired-locale");
  assert.equal(result.contentLanguage, "en");
  assert.match(result.message, /Shortlisted/);
});

test("interview dates render in the requested formatting locale", () => {
  const input = {...event, eventCode:"INTERVIEW_REMINDER", eventData:{jobTitle:"Chef",scheduledAt:"2026-09-01T04:30:00Z"}};
  const result = localizeNotification(input, "hi");
  assert.equal(result.translationFallback, false);
  assert.doesNotMatch(result.message, /\{scheduledAt\}|Invalid Date/);
  assert.match(result.message, /2026/);
});
