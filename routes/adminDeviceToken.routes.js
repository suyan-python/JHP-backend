import express from "express";
import { registerAdminDeviceToken } from "../controller/adminDeviceToken.controller.js";

const router = express.Router();

router.post("/register", registerAdminDeviceToken);

export default router;
