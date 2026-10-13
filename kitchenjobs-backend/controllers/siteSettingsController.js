import SiteSettings from "../models/SiteSettings.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { publicSiteSocialLinks } from "../utils/siteSocialLinks.js";

export const getPublicSiteSettings = asyncHandler(async (_req, res) => {
  const settings = await SiteSettings.findOne({ key: "default" })
    .select("socialLinks features.chatbotEnabled -_id")
    .lean();

  res.status(200).json({
    success: true,
    data: {
      socialLinks: publicSiteSocialLinks(settings?.socialLinks),
      chatbotEnabled: settings?.features?.chatbotEnabled !== false,
    },
  });
});
