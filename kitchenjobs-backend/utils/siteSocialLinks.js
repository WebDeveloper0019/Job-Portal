const SOCIAL_HOSTS = Object.freeze({
  linkedin: ["linkedin.com"],
  instagram: ["instagram.com"],
  facebook: ["facebook.com", "fb.com"],
  twitter: ["x.com", "twitter.com"],
  youtube: ["youtube.com", "youtu.be"],
});

const hostAllowed = (hostname, allowedHosts) =>
  allowedHosts.some((host) => hostname === host || hostname.endsWith(`.${host}`));

export const sanitizeSiteSocialLinks = (input = {}) => {
  const links = {};
  const errors = {};

  Object.entries(SOCIAL_HOSTS).forEach(([network, allowedHosts]) => {
    const value = String(input?.[network] || "").trim();
    if (!value) {
      links[network] = "";
      return;
    }

    try {
      const url = new URL(value);
      const hostname = url.hostname.toLowerCase();
      if (
        url.protocol !== "https:" ||
        url.username ||
        url.password ||
        !hostAllowed(hostname, allowedHosts)
      ) {
        throw new Error("Invalid social URL");
      }
      url.hash = "";
      links[network] = url.toString();
    } catch {
      errors[network] = `Enter a valid HTTPS ${network === "twitter" ? "X / Twitter" : network} profile URL.`;
    }
  });

  return { links, errors };
};

export const publicSiteSocialLinks = (input = {}) =>
  sanitizeSiteSocialLinks(input).links;
