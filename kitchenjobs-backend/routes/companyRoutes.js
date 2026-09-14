import express from "express";
import {
  acceptCompanyInvitation,
  activateCompanyWorkspace,
  createCompanyLocation,
  createCompanyReview,
  followCompany,
  getCompanyFollowStatus,
  getMyCompanies,
  getPublicCompany,
  getPublicCompanySitemap,
  getPublicCompanyOutlet,
  getPublicCompanyReviews,
  getPublicCompanySalaryInsights,
  getSimilarCompanies,
  inviteCompanyMember,
  listCompanyLocations,
  listCompanyMembers,
  listPublicCompanies,
  listPublicCompanyJobs,
  unfollowCompany,
  uploadCompanyCoverImage,
  uploadCompanyMedia,
  updateCompany,
  updateCompanyLocation,
  updateCompanyMember,
} from "../controllers/companyController.js";
import { allowRoles, protect } from "../middlewares/auth.middleware.js";
import { uploadCompanyCoverImageFile, uploadCompanyMediaImageFile } from "../middlewares/uploadMiddleware.js";

const router = express.Router();
router.get("/", listPublicCompanies);
router.get("/public/sitemap", getPublicCompanySitemap);
router.get("/public/:slug", getPublicCompany);
router.get("/public/:slug/jobs", listPublicCompanyJobs);
router.get("/public/:slug/locations/:locationId", getPublicCompanyOutlet);
router.get("/public/:slug/reviews", getPublicCompanyReviews);
router.get("/public/:slug/salary-insights", getPublicCompanySalaryInsights);
router.get("/public/:slug/similar", getSimilarCompanies);

router.use(protect);
router.get("/public/:slug/follow", allowRoles("candidate"), getCompanyFollowStatus);
router.post("/public/:slug/follow", allowRoles("candidate"), followCompany);
router.delete("/public/:slug/follow", allowRoles("candidate"), unfollowCompany);
router.post("/public/:slug/reviews", allowRoles("candidate"), createCompanyReview);
router.use(allowRoles("recruiter"));
router.get("/mine", getMyCompanies);
router.post("/invitations/:membershipId/accept", acceptCompanyInvitation);
router.post("/:companyId/activate", activateCompanyWorkspace);
router.patch("/:companyId", updateCompany);
router.get("/:companyId/members", listCompanyMembers);
router.post("/:companyId/members", inviteCompanyMember);
router.patch("/:companyId/members/:membershipId", updateCompanyMember);
router.get("/:companyId/locations", listCompanyLocations);
router.post("/:companyId/locations", createCompanyLocation);
router.patch("/:companyId/locations/:locationId", updateCompanyLocation);
router.post("/:companyId/cover-image", uploadCompanyCoverImageFile, uploadCompanyCoverImage);
router.post("/:companyId/media", uploadCompanyMediaImageFile, uploadCompanyMedia);

export default router;
