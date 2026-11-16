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

  return errors;
};

export const blogFieldLabel = (field) => BLOG_FIELD_LABELS[field] || field;
