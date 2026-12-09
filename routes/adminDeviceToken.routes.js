import express from "express";
import {
  registerAdminDeviceToken,
  sendTestNotification,
} from "../controller/adminDeviceToken.controller.js";

const router = express.Router();

router.post("/register", registerAdminDeviceToken);
router.post("/test", sendTestNotification);

export default router;
