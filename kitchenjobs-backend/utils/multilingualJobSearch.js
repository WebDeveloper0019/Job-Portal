import aliases from "../config/jobSearchAliases.generated.json" with { type: "json" };

export const normalizeJobSearchTerm = (value) => String(value || "")
  .normalize("NFKC")
  .toLocaleLowerCase("en-IN")
  .replace(/[^\p{L}\p{M}\p{N}]+/gu, " ")
  .trim();

const canonicalRoleByAlias = new Map();
for (const [canonicalRoleKey, definition] of Object.entries(aliases)) {
  const values = [...Object.values(definition.labels || {}), ...(definition.aliases || [])];
  for (const value of values) canonicalRoleByAlias.set(normalizeJobSearchTerm(value), canonicalRoleKey);
}

export const resolveCanonicalRoleFromSearch = (value) => canonicalRoleByAlias.get(normalizeJobSearchTerm(value)) || "";

export const resolveRoleSearchAliases = (value) => {
  const definition = aliases[resolveCanonicalRoleFromSearch(value)];
  return definition ? [...new Set([definition.labels.en, ...definition.aliases.filter((alias) => /^[a-z ]+$/i.test(alias))])] : [];
};
