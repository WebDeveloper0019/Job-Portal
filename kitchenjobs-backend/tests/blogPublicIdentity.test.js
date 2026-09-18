import test from "node:test";
import assert from "node:assert/strict";
import {
  getPublicBlogAuthor,
  PUBLIC_BLOG_AUTHOR_NAME,
} from "../services/blogPublicIdentity.js";

test("public blogs use the KitchenJobs editorial identity, not an admin account", () => {
  assert.equal(PUBLIC_BLOG_AUTHOR_NAME, "KitchenJobs Team");
  assert.equal(getPublicBlogAuthor({ name: "SEO Admin" }), "KitchenJobs Team");
});
