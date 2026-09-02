// Missing noncritical translations inherit English at the leaf, not namespace, level.
export function mergeMessages(fallback, translated) {
  const result = { ...fallback };
  for (const [key, value] of Object.entries(translated || {})) {
    if (value && typeof value === "object" && !Array.isArray(value)) {
      result[key] = mergeMessages(fallback?.[key] || {}, value);
    } else if (typeof value === "string" && value.trim()) {
      result[key] = value;
    }
  }
  return result;
}
