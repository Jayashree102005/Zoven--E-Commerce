
import express from "express";

import {
  registerCustomer,
  loginCustomer,
  loginAdmin,
  googleLogin,
} from "../controllers/authController";

import authMiddleware from "../middleware/authMiddleware";

const router = express.Router();

// Customer Registration
router.post("/register", registerCustomer);

// Customer Login
router.post("/login", loginCustomer);

// Admin Login
router.post("/admin/login", loginAdmin);

// Google Login / Signup
router.post("/google", googleLogin);

// Protected Customer Profile
router.get("/profile", authMiddleware, (req, res) => {
  res.status(200).json({
    message: "Customer authenticated successfully",
    user: req.user,
  });
});

export default router;
