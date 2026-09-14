import express from "express";
import { getPublishedBlogPostBySlug, getPublishedBlogPosts, getPublishedBlogSitemap } from "../controllers/blogController.js";

const router = express.Router();
router.get("/", getPublishedBlogPosts);
router.get("/sitemap", getPublishedBlogSitemap);
router.get("/:slug", getPublishedBlogPostBySlug);
export default router;
