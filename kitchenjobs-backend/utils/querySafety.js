const escapeRegExp = (value) =>
  String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export const getSafePagination = (
  query,
  { defaultLimit = 10, maxLimit = 50, maxPage = 1000 } = {}
) => {
  const page = Math.min(Math.max(Number(query.page) || 1, 1), maxPage);
  const limit = Math.min(
    Math.max(Number(query.limit) || defaultLimit, 1),
    maxLimit
  );
  return { page, limit, skip: (page - 1) * limit };
};

export const getSafeSearchRegex = (value, maxLength = 80) => {
  const keyword = String(value || "").trim().slice(0, maxLength);
  return keyword ? new RegExp(escapeRegExp(keyword), "i") : null;
};
