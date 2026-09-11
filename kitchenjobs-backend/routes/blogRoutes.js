import express from "express";
import { getPublishedBlogPostBySlug, getPublishedBlogPosts } from "../controllers/blogController.js";

const router = express.Router();
router.get("/", getPublishedBlogPosts);
router.get("/:slug", getPublishedBlogPostBySlug);
export default router;
