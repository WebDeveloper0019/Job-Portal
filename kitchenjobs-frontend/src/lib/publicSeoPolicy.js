import { stripExperienceLocale } from "./candidateLocale.js";

export function isPrivateSeoPath(pathname) {
  const path = stripExperienceLocale(pathname);
  return /^\/(?:candidate|recruiter|kj-ops-console|kj-ops-access|auth|api|login|register|forgot-password|reset-password|verify-email|create-password|checkout|cart|billing|payment-result|notifications)(?:\/|$)/.test(path);
}

export const sitemapPublicPaths = [
  "", "/jobs", "/internships", "/companies", "/hiring-solutions", "/pricing", "/recruiter-pricing",
  "/contact-sales", "/about", "/contact", "/blog", "/career-guide",
  "/resume-tips", "/interview-tips", "/employer-guide", "/recruiter-faqs",
  "/help-center", "/fraud-alert", "/privacy-policy", "/terms-conditions",
  "/cookie-policy", "/cancellation-refund-policy", "/success-stories", "/sitemap", "/ai",
];
