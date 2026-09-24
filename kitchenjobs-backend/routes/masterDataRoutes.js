import express from "express";
import {
  createAdminMasterData,
  deleteAdminMasterData,
  getMasterCountries,
  listAdminMasterData,
  searchMasterData,
  updateAdminMasterData,
} from "../controllers/masterDataController.js";
import { protectAdmin } from "../middlewares/auth.middleware.js";
import { requireAdminAccess, requireAdminEditor } from "../middlewares/adminAccess.middleware.js";

const router = express.Router();

router.get("/countries", getMasterCountries);
router.get("/search", searchMasterData);

router.use("/admin", protectAdmin, requireAdminAccess("master_data"), requireAdminEditor);
router.get("/admin", listAdminMasterData);
router.post("/admin", createAdminMasterData);
router.patch("/admin/:itemId", updateAdminMasterData);
router.delete("/admin/:itemId", deleteAdminMasterData);

export default router;
