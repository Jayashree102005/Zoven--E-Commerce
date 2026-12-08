
import express from "express";
import authMiddleware from "../middleware/authMiddleware";

import {
  getMyAddress,
  addAddress,
  updateAddress,
  setDefaultAddress,
  deleteAddress,
} from "../controllers/addressController";

const router = express.Router();

router.get("/my", authMiddleware, getMyAddress);
router.post("/", authMiddleware, addAddress);
router.put("/:id", authMiddleware, updateAddress);
router.patch("/:id/default", authMiddleware, setDefaultAddress);
router.delete("/:id", authMiddleware, deleteAddress);

export default router;
