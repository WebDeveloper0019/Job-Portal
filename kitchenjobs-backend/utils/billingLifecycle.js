export const calculateExtendedExpiry = (currentExpiry, durationDays, now = new Date()) => {
  const parsed = currentExpiry ? new Date(currentExpiry) : null;
  const anchor = parsed && Number.isFinite(parsed.getTime()) && parsed > now ? parsed : now;
  return new Date(anchor.getTime() + Number(durationDays || 0) * 86400000);
};

export const isPaidPlanDowngrade = ({ currentKey, requestedKey, expiresAt, ranks, now = new Date() }) => {
  const expiry = expiresAt ? new Date(expiresAt) : null;
  return Boolean(
    expiry &&
    Number.isFinite(expiry.getTime()) &&
    expiry > now &&
    Number(ranks?.[requestedKey] ?? -1) < Number(ranks?.[currentKey] ?? -1)
  );
};
