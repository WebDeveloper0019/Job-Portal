export const BLOG_FIELD_LIMITS = Object.freeze({
  title: 180,
  slug: 120,
  excerpt: 320,
  summary: 1000,
  content: 30000,
  finalThought: 2000,
  coverImageAlt: 160,
  seoTitle: 180,
  seoDescription: 320,
  focusKeyword: 120,
  canonicalUrl: 600,
});

export const BLOG_PUBLISHING_LIMITS = Object.freeze({
  excerptMin: 80,
  summaryMin: 120,
  readableContentMin: 1200,
  sourcesMax: 20,
});

export const BLOG_FIELD_LABELS = Object.freeze({
  title: "Title",
  slug: "Slug",
  category: "Category",
  excerpt: "Excerpt",
  summary: "Article summary",
  content: "Content",
  finalThought: "Final thought",
  coverImageAlt: "Cover image alt text",
  seoTitle: "SEO title",
  seoDescription: "Meta description",
  focusKeyword: "Focus keyword",
  canonicalUrl: "Canonical URL",
  tags: "Tags",
  faqs: "FAQs",
  editorialAuthorName: "Responsible author",
  editorialAuthorBio: "Author responsibility",
  editorialReviewerName: "Editorial reviewer",
  editorialReviewedAt: "Review date",
  editorialSources: "Sources",
  originalWorkConfirmed: "Original-work confirmation",
});

const backendFieldAliases = {
  "coverImage.alt": "coverImageAlt",
  "coverImage.url": "coverImageUrl",
  "coverImage.key": "coverImageKey",
  "seo.title": "seoTitle",
  "seo.description": "seoDescription",
  "seo.focusKeyword": "focusKeyword",
  "seo.canonicalUrl": "canonicalUrl",
};

const text = (value) => String(value || "").trim();

const readableContent = (value) => text(value)
  .replace(/<[^>]+>/g, " ")
  .replace(/[#*_`>\[\]()~-]/g, " ")
  .replace(/\s+/g, " ")
  .trim();

const isPublicHttpsUrl = (value) => {
  try {
    const url = new URL(text(value));
    const hostname = url.hostname.toLowerCase();
    if (url.protocol !== "https:" || url.username || url.password || !hostname) return false;
    if (hostname === "localhost" || hostname.endsWith(".localhost") || hostname.endsWith(".local")) return false;
    if (hostname === "::1" || hostname === "[::1]") return false;
    if (/^(?:127\.|10\.|192\.168\.|169\.254\.)/.test(hostname)) return false;
    const private172 = hostname.match(/^172\.(\d{1,3})\./);
    return !(private172 && Number(private172[1]) >= 16 && Number(private172[1]) <= 31);
  } catch {
    return false;
  }
};

const isKitchenJobsCanonical = (value) => {
  if (!text(value)) return true;
  try {
    const url = new URL(text(value));
    return url.protocol === "https:" && ["kitchenjobs.in", "www.kitchenjobs.in"].includes(url.hostname.toLowerCase());
  } catch {
    return false;
  }
};

const normalizeSourceRows = (sources) => (Array.isArray(sources) ? sources : [])
  .map((source) => ({ title: text(source?.title), url: text(source?.url) }))
  .filter((source) => source.title || source.url);

export const normalizeBlogFieldErrors = (errors = {}) =>
  Object.fromEntries(
    Object.entries(errors).map(([field, message]) => [
      backendFieldAliases[field] || field.replace(/\.\d+\..*$/, ""),
      String(message || "Please review this field."),
    ])
  );

export const validateBlogForm = (form = {}) => {
  const errors = {};
  if (!text(form.title)) errors.title = "Enter the article title.";
  if (!text(form.slug)) errors.slug = "Enter a readable URL slug.";
  if (!text(form.category)) errors.category = "Select a blog category.";
  if (!text(form.content)) errors.content = "Write the article content before saving.";

  Object.entries(BLOG_FIELD_LIMITS).forEach(([field, limit]) => {
    const length = text(form[field]).length;
    if (length > limit) {
      errors[field] = `${BLOG_FIELD_LABELS[field]} must be ${limit} characters or fewer; currently ${length}.`;
    }
  });

  const tags = String(form.tags || "").split(",").map((tag) => tag.trim()).filter(Boolean);
  if (tags.length > 12) errors.tags = `Use no more than 12 tags; currently ${tags.length}.`;
  if (tags.some((tag) => tag.length > 60)) errors.tags = "Each tag must be 60 characters or fewer.";

  const incompleteFaq = (form.faqs || []).find((faq) => Boolean(text(faq?.question)) !== Boolean(text(faq?.answer)));
  if (incompleteFaq) errors.faqs = "Complete both the question and answer for every FAQ, or remove the incomplete row.";

  if (!isKitchenJobsCanonical(form.canonicalUrl)) {
    errors.canonicalUrl = "Use an HTTPS KitchenJobs URL, or leave this advanced field blank for the automatic canonical URL.";
  }

  const sources = normalizeSourceRows(form.editorialSources);
  if (sources.length > BLOG_PUBLISHING_LIMITS.sourcesMax) {
    errors.editorialSources = `Add no more than ${BLOG_PUBLISHING_LIMITS.sourcesMax} sources.`;
  } else if (sources.some((source) => !source.title || !source.url)) {
    errors.editorialSources = "Complete both the source title and HTTPS URL, or remove the incomplete source.";
  } else if (sources.some((source) => !isPublicHttpsUrl(source.url))) {
    errors.editorialSources = "Every source must use a complete public HTTPS URL.";
  } else if (new Set(sources.map((source) => source.url.toLowerCase())).size !== sources.length) {
    errors.editorialSources = "Remove duplicate source URLs.";
  }

  if (form.status === "published") {
    if (text(form.excerpt).length < BLOG_PUBLISHING_LIMITS.excerptMin) {
      errors.excerpt = `Write a specific article preview of at least ${BLOG_PUBLISHING_LIMITS.excerptMin} characters.`;
    }
    if (text(form.summary).length < BLOG_PUBLISHING_LIMITS.summaryMin) {
      errors.summary = `Add an original summary of at least ${BLOG_PUBLISHING_LIMITS.summaryMin} characters.`;
    }
    if (readableContent(form.content).length < BLOG_PUBLISHING_LIMITS.readableContentMin) {
      errors.content = `A published guide must contain at least ${BLOG_PUBLISHING_LIMITS.readableContentMin.toLocaleString("en-IN")} characters of useful reader content.`;
    }
    if (!text(form.coverImageUrl) || !text(form.coverImageAlt)) {
      errors.coverImageAlt = "Upload a cover image and describe it accurately.";
    }
    if (!text(form.editorialAuthorName)) errors.editorialAuthorName = "Identify the responsible author or editorial team.";
    if (!text(form.editorialAuthorBio)) errors.editorialAuthorBio = "Explain the author or editorial team's relevant responsibility.";
    if (!text(form.editorialReviewerName)) {
      errors.editorialReviewerName = "Identify the person responsible for editorial review.";
    } else if (text(form.editorialReviewerName).toLowerCase() === text(form.editorialAuthorName).toLowerCase()) {
      errors.editorialReviewerName = "The editorial reviewer must be different from the responsible author or team.";
    }
    const reviewedAt = text(form.editorialReviewedAt);
    if (!reviewedAt || !Number.isFinite(Date.parse(reviewedAt))) {
      errors.editorialReviewedAt = "Enter the date this article was reviewed.";
    } else {
      const today = new Date();
      today.setHours(23, 59, 59, 999);
      if (new Date(reviewedAt) > today) errors.editorialReviewedAt = "The manual review date cannot be in the future.";
    }
    if (!sources.length) errors.editorialSources = "Add at least one relevant supporting source with a public HTTPS URL.";
    if (form.originalWorkConfirmed !== true) {
      errors.originalWorkConfirmed = "Confirm that the article is original and has been manually reviewed.";
    }
  }

  return errors;
};

export const blogFieldLabel = (field) => BLOG_FIELD_LABELS[field] || field;
