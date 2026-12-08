
import express from "express";

import {
  processDemoPayment,
  validateCoupon,
  getAllPaymentsForAdmin,
} from "../controllers/paymentController";

import authMiddleware, {
  adminOnly,
} from "../middleware/authMiddleware";

const router = express.Router();

// Validate coupon
router.post("/validate-coupon", validateCoupon);

// Process demo payment
router.post("/checkout", authMiddleware, processDemoPayment);

// Admin payment management
router.get(
  "/admin/all",
  authMiddleware,
  adminOnly,
  getAllPaymentsForAdmin
);

export default router;
