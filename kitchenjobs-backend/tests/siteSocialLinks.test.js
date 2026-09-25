import test from "node:test";
import assert from "node:assert/strict";
import { sanitizeSiteSocialLinks } from "../utils/siteSocialLinks.js";

test("accepts official HTTPS social profile hosts", () => {
  const { links, errors } = sanitizeSiteSocialLinks({
    linkedin: "https://www.linkedin.com/company/kitchenjobs",
    instagram: "https://instagram.com/kitchenjobs/",
    facebook: "https://www.facebook.com/kitchenjobs#about",
    twitter: "https://x.com/kitchenjobs",
    youtube: "https://youtube.com/@kitchenjobs",
  });

  assert.deepEqual(errors, {});
  assert.equal(links.linkedin, "https://www.linkedin.com/company/kitchenjobs");
  assert.equal(links.facebook, "https://www.facebook.com/kitchenjobs");
  assert.equal(links.youtube, "https://youtube.com/@kitchenjobs");
});

test("rejects insecure, credentialed and lookalike social URLs", () => {
  const { links, errors } = sanitizeSiteSocialLinks({
    linkedin: "http://linkedin.com/company/kitchenjobs",
    instagram: "https://instagram.com.evil.example/kitchenjobs",
    facebook: "https://user:secret@facebook.com/kitchenjobs",
    twitter: "javascript:alert(1)",
    youtube: "https://example.com/kitchenjobs",
  });

  assert.equal(Object.keys(errors).length, 5);
  assert.equal(links.linkedin, undefined);
});

test("keeps empty social fields hidden without validation errors", () => {
  const { links, errors } = sanitizeSiteSocialLinks({});

  assert.deepEqual(errors, {});
  assert.deepEqual(links, {
    linkedin: "",
    instagram: "",
    facebook: "",
    twitter: "",
    youtube: "",
  });
});
