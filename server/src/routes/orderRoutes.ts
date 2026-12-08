
import express from "express";

import {
  createOrder,
  getMyOrders,
  getAllOrders,
  updateOrderStatus,
} from "../controllers/orderController";

import authMiddleware, {
  adminOnly,
} from "../middleware/authMiddleware";

const router = express.Router();

// Customer Routes
router.post("/", authMiddleware, createOrder);
router.get("/my", authMiddleware, getMyOrders);

// Admin Routes
router.get(
  "/admin/all",
  authMiddleware,
  adminOnly,
  getAllOrders
);

router.patch(
  "/admin/:id/status",
  authMiddleware,
  adminOnly,
  updateOrderStatus
);

export default router;
