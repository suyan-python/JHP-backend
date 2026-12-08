import express from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import rateLimit from "express-rate-limit";
import { adminAuth } from "../middleware/adminAuth.js";

const router = express.Router();

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    message: "Too many login attempts. Try again later.",
  },
});

router.post("/login", loginLimiter, async (req, res) => {
  try {
    const { adminID, password } = req.body ?? {};

    if (
      typeof adminID !== "string" ||
      !adminID ||
      typeof password !== "string" ||
      !password
    ) {
      return res.status(400).json({
        message: "Admin ID and password are required",
      });
    }

    if (
      !process.env.ADMIN_ID ||
      !process.env.ADMIN_PASSWORD_HASH ||
      !process.env.JWT_SECRET
    ) {
      console.error(
        "Admin login unavailable: required environment configuration is missing",
      );
      return res.status(500).json({
        message: "Admin authentication is not configured",
      });
    }

    const validID = adminID === process.env.ADMIN_ID;

    const validPassword = await bcrypt.compare(
      password,
      process.env.ADMIN_PASSWORD_HASH,
    );

    if (!validID || !validPassword) {
      return res.status(401).json({
        message: "Invalid admin credentials",
      });
    }

    const token = jwt.sign(
      {
        role: "admin",
      },
      process.env.JWT_SECRET,
      {
        expiresIn: process.env.JWT_EXPIRES_IN || "15m",
      },
    );

    return res.json({
      message: "Login successful",
      token,
    });
  } catch (error) {
    console.error("Admin login error:", error);

    return res.status(500).json({
      message: "Login failed",
    });
  }
});

// Verify existing admin session
router.get("/verify", adminAuth, (req, res) => {
  return res.status(200).json({
    authenticated: true,
    message: "Admin session is valid",
  });
});

export default router;
