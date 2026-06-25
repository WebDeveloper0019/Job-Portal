const unsafeMarkupPattern =
  /<\s*\/?\s*[a-z][^>]*>|javascript\s*:|data\s*:\s*text\/html/i;
const linkPattern =
  /(?:https?:\/\/|www\.|(?:[a-z0-9-]+\.)+(?:com|in|org|net|co|io|me|biz|info|xyz|online|site|app|dev|ai)(?:[/?#:]|\b)|bit\.ly|tinyurl\.com|t\.me|wa\.me)/i;

export const containsProhibitedFormContent = (value) => {
  const text = String(value || "").normalize("NFKC");
  return unsafeMarkupPattern.test(text) || linkPattern.test(text);
};
