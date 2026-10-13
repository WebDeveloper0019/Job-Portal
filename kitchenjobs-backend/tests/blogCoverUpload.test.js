import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const read = (path) => readFile(new URL(path, import.meta.url), "utf8");

test("blog covers retain the 800 KB limit and return a verified public R2 URL", async () => {
  const [upload, controller] = await Promise.all([
    read("../middlewares/uploadMiddleware.js"),
    read("../controllers/adminController.js"),
  ]);

  assert.match(upload, /uploadBlogCoverImageFile[\s\S]*maxSizeBytes:\s*800 \* 1024/);
  assert.match(controller, /if \(!uploadedFile\.url\)/);
  assert.match(controller, /BLOG_IMAGE_PUBLIC_URL_MISSING/);
  assert.match(controller, /deleteFromR2\(uploadedFile\.key, \{ isPublic: true \}\)/);
});

test("upload errors distinguish invalid files from server failures", async () => {
  const middleware = await read("../middlewares/errorMiddleware.js");
  assert.match(middleware, /err\?\.name === "MulterError"/);
  assert.match(middleware, /LIMIT_FILE_SIZE/);
  assert.match(middleware, /statusCode = err\.code === "LIMIT_FILE_SIZE" \? 413 : 400/);
});
