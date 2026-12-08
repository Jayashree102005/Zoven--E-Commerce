
import express from "express";
import multer from "multer";

import { uploadProductImage } from "../controllers/uploadController";
import authMiddleware, {
  adminOnly,
} from "../middleware/authMiddleware";

const router = express.Router();

const storage = multer.memoryStorage();

const upload = multer({
  storage,
  limits: {
    fileSize: 5 * 1024 * 1024,
  },
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith("image/")) {
      cb(null, true);
    } else {
      cb(new Error("Only image files are allowed"));
    }
  },
});

router.post(
  "/image",
  authMiddleware,
  adminOnly,
  upload.single("image"),
  uploadProductImage
);

export default router;
