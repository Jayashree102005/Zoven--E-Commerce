
import express from "express";

import {
  getAllProducts,
  getProductById,
  getActiveCategories,
} from "../controllers/productController";

const router = express.Router();

// Customer products
router.get("/", getAllProducts);

// Customer active categories
router.get("/categories", getActiveCategories);

// Single product
router.get("/:id", getProductById);

export default router;
