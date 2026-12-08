
import express from "express";
import cors from "cors";
import dotenv from "dotenv";

import authRoutes from "./routes/authRoutes";
import orderRoutes from "./routes/orderRoutes";
import paymentRoutes from "./routes/paymentRoutes";
import addressRoutes from "./routes/addressRoutes";
import reviewRoutes from "./routes/reviewRoutes";
import productRoutes from "./routes/productRoutes";
import uploadRoutes from "./routes/uploadRoutes";
import adminRoutes from "./routes/adminRoutes";

import pool from "./config/db";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// ==========================================
// API ROUTES
// ==========================================

app.use("/api/auth", authRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/payments", paymentRoutes);
app.use("/api/addresses", addressRoutes);
app.use("/api/reviews", reviewRoutes);
app.use("/api/products", productRoutes);
app.use("/api/uploads", uploadRoutes);

// Admin Routes
app.use("/api/admin", adminRoutes);

// ==========================================
// HOME ROUTE
// ==========================================

app.get("/", (req, res) => {
  res.json({
    message: "ZentroCart API is running successfully 🚀",
  });
});
// PUBLIC STORE INFORMATION
app.get("/api/store-info", async (req, res) => {
  try {
    const result = await pool.query(
      "SELECT settings FROM store_settings WHERE id = 1"
    );

    const settings = result.rows[0]?.settings || {};

    res.json({
      storeName: settings.storeName || "Zoven",
      storeEmail: settings.storeEmail || "",
      storePhone: settings.storePhone || "",
      storeAddress: settings.storeAddress || "",
    });
  } catch (error) {
    console.error("Store information error:", error);
    res.status(500).json({
      message: "Unable to fetch store information",
    });
  }
});
// ==========================================
// DATABASE CONNECTION TEST
// ==========================================

app.get("/api/test-db", async (req, res) => {
  try {
    const result = await pool.query("SELECT NOW()");

    res.json({
      message: "PostgreSQL connected successfully!",
      databaseTime: result.rows[0].now,
    });
  } catch (error) {
    console.error("Database connection error:", error);

    res.status(500).json({
      message: "Database connection failed",
    });
  }
});

// ==========================================
// START SERVER
// ==========================================

app.listen(PORT, () => {
  console.log(`ZentroCart server running on port ${PORT}`);
});
