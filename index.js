import express from "express";
import dotenv from "dotenv";
import cors from "cors";
import bodyParser from "body-parser";

// Database and Routes
// import connectDBMOGO from "./config/db.js";
import connectDB from "./config/db.js";
import { productRoutes } from "./routes/productRoutes.js";
import { cartRoutes } from "./routes/cartRoutes.js";
import orderRoutes from "./routes/orderRoutes.js";
import adminRoutes from "./routes/adminRoutes.js";
import aiRoutes from "./routes/aiRoutes.js";
import adminDeviceTokenRoutes from "./routes/adminDeviceToken.routes.js";

// Payment Controllers
// import {
//   EsewaInitiatePayment,
//   EsewaSuccessCallback,
//   paymentStatus,
// } from "./controller/esewa.controller.js";
import emailRouter from "./routes/emailRoutes.js";
import wholesaleRoutes from "./routes/wholesaleRoutes.js";
import esewaRoutes from "./routes/esewaRoutes.js";
import newsletterRoutes from "./routes/newsletterRoutes.js";
import adminAuthRoutes from "./routes/adminAuthRoutes.js";
import { adminAuth } from "./middleware/adminAuth.js";

// Initialize environment variables
dotenv.config();

// Connect to MongoDB
connectDB();

// App initialization
const app = express();
const PORT = process.env.PORT || 5000;

// Render forwards requests through one proxy, which supplies the client IP.
app.set("trust proxy", 1);

const allowedOrigins = [
  "http://localhost:5173",
  "https://jewelhimalayanproducts.com",
  "https://www.jewelhimalayanproducts.com",
  "https://localhost",
  "http://localhost",
];

const corsOptions = {
  origin: (origin, callback) => {
    // Allow requests without an Origin header (e.g. native apps)
    if (!origin || allowedOrigins.includes(origin)) {
      return callback(null, true);
    }

    return callback(new Error("Not allowed by CORS"));
  },
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
  optionsSuccessStatus: 204,
};

app.use(cors(corsOptions));

// Middleware
app.use(express.json());
app.use(bodyParser.urlencoded({ extended: true }));

// Public routes
app.get("/api/health", (req, res) => res.send("Backend Server Running"));

app.use("/products", productRoutes);
app.use("/cart", cartRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/emails", emailRouter);
app.use("/api", wholesaleRoutes);
app.use("/api/newsletter", newsletterRoutes);
app.use("/api/payment", esewaRoutes);

// Public admin login
app.use("/api/admin/auth", adminAuthRoutes);

// Protected admin routes
app.use("/api/admin", adminAuth, adminRoutes);
app.use("/api/admin", adminAuth, aiRoutes);
app.use("/api/admin/devices", adminAuth, adminDeviceTokenRoutes);

// app.post("/initiate-payment", EsewaInitiatePayment);
// app.post("/payment-status", paymentStatus);
// app.get("/api/esewa/success", EsewaSuccessCallback);

app.get("/", (req, res) => {
  res.send("API is working");
});

// Start the server
app.listen(PORT, "0.0.0.0", () => {
  console.log(`🚀 Server running on port ${PORT}`);
});
