import assert from "node:assert/strict";
import test from "node:test";
import BlogPost from "../models/BlogPost.js";

test("blog posts support English and Hindi FAQ question-answer rows", () => {
  assert.ok(BlogPost.schema.path("faqs"));
  assert.ok(BlogPost.schema.path("translations.hi.faqs"));
  const post = new BlogPost({
    title: "FAQ test article",
    slug: "faq-test-article",
    content: "Test content",
    faqs: [{ question: "A question?", answer: "An answer." }],
    translations: { hi: { faqs: [{ question: "एक सवाल?", answer: "एक जवाब।" }] } },
  });
  assert.equal(post.faqs[0].question, "A question?");
  assert.equal(post.translations.hi.faqs[0].answer, "एक जवाब।");
});
