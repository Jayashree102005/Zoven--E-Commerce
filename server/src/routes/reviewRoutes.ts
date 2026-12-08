
import express from "express";

import {
  addOrUpdateReview,
  getProductReviews,
  getMyProductReview,
  getAllReviewsForAdmin,
  deleteReviewByAdmin,
} from "../controllers/reviewController";

import authMiddleware, {
  adminOnly,
} from "../middleware/authMiddleware";

const router = express.Router();

// ==========================================
// ADMIN ROUTES
// ==========================================

// Admin: Get all product reviews
router.get(
  "/admin/all",
  authMiddleware,
  adminOnly,
  getAllReviewsForAdmin
);

// Admin: Delete a review
router.delete(
  "/admin/:reviewId",
  authMiddleware,
  adminOnly,
  deleteReviewByAdmin
);

// ==========================================
// CUSTOMER ROUTES
// ==========================================

// Public: Get all reviews for a product
router.get("/:productId", getProductReviews);

// Customer: Get own review for a product
router.get("/:productId/my", authMiddleware, getMyProductReview);

// Customer: Add or update review
router.post("/", authMiddleware, addOrUpdateReview);

export default router;
