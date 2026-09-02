export function readableMessageFallback({ key = "" } = {}) {
  const leaf = String(key).split(".").filter(Boolean).at(-1) || "Text unavailable";
  const words = leaf
    .replace(/[_-]+/gu, " ")
    .replace(/([a-z\d])([A-Z])/gu, "$1 $2")
    .trim();
  return words ? `${words.charAt(0).toUpperCase()}${words.slice(1)}` : "Text unavailable";
}
